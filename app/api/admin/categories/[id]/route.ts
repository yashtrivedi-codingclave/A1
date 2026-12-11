import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { z } from "zod";

const schema = z.object({
  image: z.string().refine(isCloudinaryImageUrl, "Upload the category image to Cloudinary").nullable().optional(),
  name:  z.string().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 422 });

  const category = await prisma.category.update({
    where: { id },
    data: parsed.data,
  }).catch(() => null);

  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 });

  revalidateTag("categories", { expire: 0 });
  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ category });
}
