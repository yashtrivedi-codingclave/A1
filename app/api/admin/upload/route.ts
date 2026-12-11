import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "video/mp4",
]);

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "File type not allowed. Supported: JPEG, PNG, WebP, GIF, AVIF, MP4" },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (max 10 MB)" }, { status: 400 });
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return NextResponse.json(
      { error: "Media uploads are not configured (missing CLOUDINARY_CLOUD_NAME)" },
      { status: 503 }
    );
  }

  let uploaded: { url: string; publicId: string };
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    uploaded = await uploadToCloudinary(buffer, {
      folder: "a1liquidation",
      filename: file.name,
    });
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    return NextResponse.json({ error: "Upload to Cloudinary failed" }, { status: 502 });
  }

  if (!isCloudinaryImageUrl(uploaded.url)) {
    return NextResponse.json({ error: "Upload to Cloudinary failed" }, { status: 502 });
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      url: uploaded.url,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
    },
  });

  return NextResponse.json({ asset });
}
