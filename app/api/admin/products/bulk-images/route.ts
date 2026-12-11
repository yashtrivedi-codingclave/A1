import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import {
  MAX_PRODUCT_PHOTO_BYTES,
  photoKeysFromFilename,
  photoSlugPrefix,
  type ProductPhotoKey,
  type ProductPhotoPreview,
} from "@/lib/bulk-product-photos";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

const fileMetadata = z.object({ name: z.string().min(1).max(255), size: z.number().int().nonnegative() });
const previewRequest = z.object({ files: z.array(fileMetadata).min(1).max(250) });
const imageFormats = ["jpg", "png", "webp", "avif"];
const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function fileSizeError(size: number) {
  if (!size) return "The file is empty.";
  if (size > MAX_PRODUCT_PHOTO_BYTES) return "Choose a photo under 4 MB.";
}

async function findProducts(keys: ProductPhotoKey[]) {
  const prefixes = [...new Set(keys.map(photoSlugPrefix))];
  if (!prefixes.length) return [];
  return prisma.product.findMany({
    where: {
      deletedAt: null,
      OR: prefixes.map((startsWith) => ({ slug: { startsWith } })),
    },
    orderBy: { slug: "asc" },
    select: { slug: true, title: true, _count: { select: { images: true } } },
  });
}

function resolveMatch(keys: ProductPhotoKey[], products: Awaited<ReturnType<typeof findProducts>>) {
  const choices = keys.map((key) => ({
    key,
    products: products.filter(({ slug }) => slug.startsWith(photoSlugPrefix(key))),
  })).filter(({ products }) => products.length);

  if (!choices.length) return { error: "No product matches this SKU or Item #." };
  if (choices.length > 1) return { error: "Use the HD- or COSTCO- prefix to choose the retailer." };
  return choices[0];
}

async function preview(req: Request) {
  const parsed = previewRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Select up to 250 photos to preview." }, { status: 422 });

  const inputs = parsed.data.files.map(({ name, size }) => ({
    name,
    sizeError: fileSizeError(size),
    keys: photoKeysFromFilename(name),
  }));
  const products = await findProducts(inputs.flatMap(({ keys, sizeError }) => sizeError ? [] : keys));
  const firstPass = inputs.map(({ name, sizeError, keys }): { row: ProductPhotoPreview; prefix?: string } => {
    if (sizeError || !keys.length) {
      return { row: { name, state: "blocked", message: sizeError ?? "Name the photo HD-<SKU> or COSTCO-<Item #>." } };
    }
    const match = resolveMatch(keys, products);
    if ("error" in match) return { row: { name, state: "blocked", message: match.error } };

    const missing = match.products.filter((product) => !product._count.images).length;
    return {
      prefix: photoSlugPrefix(match.key),
      row: {
        name,
        state: missing ? "ready" : "covered",
        message: missing ? "Ready to upload." : "All matching listings already have photos.",
        title: match.products[0].title,
        listings: match.products.length,
        missing,
      },
    };
  });
  const counts = new Map<string, number>();
  for (const { prefix } of firstPass) {
    if (prefix) counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
  }
  const rows = firstPass.map(({ prefix, row }): ProductPhotoPreview =>
    prefix && (counts.get(prefix) ?? 0) > 1
      ? { ...row, state: "blocked", message: "Select one photo for this SKU or Item #." }
      : row,
  );
  return Response.json({ rows });
}

async function attachMissingPhotos(key: ProductPhotoKey, url: string) {
  // Concurrent retries must both check for missing photos before inserting.
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const missing = await tx.product.findMany({
          where: {
            deletedAt: null,
            slug: { startsWith: photoSlugPrefix(key) },
            images: { none: {} },
          },
          select: { id: true, slug: true, title: true },
        });
        if (!missing.length) return [];
        await tx.productImage.createMany({
          data: missing.map(({ id, title }) => ({ productId: id, url, alt: title, sortOrder: 0 })),
        });
        return missing.map(({ slug }) => slug);
      }, { isolationLevel: "Serializable", maxWait: 10_000, timeout: 15_000 });
    } catch (error) {
      if (attempt >= 2 || typeof error !== "object" || !error || !("code" in error) || error.code !== "P2034") {
        throw error;
      }
    }
  }
}

async function upload(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || form?.getAll("file").length !== 1) {
    return Response.json({ error: "Send one photo per upload request." }, { status: 400 });
  }
  const sizeError = fileSizeError(file.size);
  if (sizeError) return Response.json({ error: sizeError }, { status: 422 });
  const keys = photoKeysFromFilename(file.name);
  if (!keys.length || (file.type && !imageTypes.includes(file.type))) {
    return Response.json({ error: "Use a SKU or Item # filename with a JPEG, PNG, WebP, or AVIF photo." }, { status: 422 });
  }

  const match = resolveMatch(keys, await findProducts(keys));
  if ("error" in match) return Response.json({ error: match.error }, { status: 422 });
  const listings = match.products.length;
  if (match.products.every(({ _count }) => _count.images > 0)) {
    return Response.json({ attached: 0, listings });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 24);
  let url: string;
  try {
    ({ url } = await uploadToCloudinary(buffer, {
      folder: `a1liquidation/products/${match.key.retailer}`,
      filename: `${match.key.identifier}-${hash}`,
      imageFormats,
    }));
  } catch (error) {
    console.error("Bulk product image upload failed", error);
    return Response.json({ error: "Cloudinary could not upload this photo." }, { status: 502 });
  }
  const slugs = await attachMissingPhotos(match.key, url);
  if (slugs.length) {
    revalidatePath("/");
    revalidatePath("/shop");
    for (const slug of slugs) revalidatePath(`/shop/${slug}`);
  }
  return Response.json({ attached: slugs.length, listings });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.startsWith("application/json")) return await preview(req);
    if (contentType.startsWith("multipart/form-data")) return await upload(req);
    return Response.json({ error: "Unsupported upload request." }, { status: 415 });
  } catch (error) {
    console.error("Bulk product photo request failed", error);
    return Response.json({ error: "Photo processing failed. Try again." }, { status: 500 });
  }
}
