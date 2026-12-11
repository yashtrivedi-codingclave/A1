import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { z } from "zod";

const schema = z.record(z.string(), z.string().max(2000));

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  const { logoUrl, faviconUrl } = parsed.data;
  if ([logoUrl, faviconUrl].some((value) => value && !isCloudinaryImageUrl(value))) {
    return NextResponse.json({ error: "Upload the logo and favicon to Cloudinary" }, { status: 422 });
  }

  // Upsert each setting
  await Promise.all(
    Object.entries(parsed.data).map(([key, value]) =>
      prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    )
  );

  revalidateTag("favicon", { expire: 0 });
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
