import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isCloudinaryImageUrl } from "@/lib/storefront-images";
import { z } from "zod";
import { HOME_HERO_KEY, parseHeroSlides } from "@/lib/home-hero";
import { extractVerificationToken } from "@/lib/seo";

const schema = z.record(z.string(), z.string());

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

  const hasOversizedValue = Object.entries(parsed.data).some(([key, value]) =>
    value.length > (key === "theme.library" ? 50_000 : key === HOME_HERO_KEY ? 40_000 : 2_000)
  );
  if (hasOversizedValue) {
    return NextResponse.json({ error: "Setting value is too long" }, { status: 422 });
  }

  for (const key of ["googleSiteVerification", "bingSiteVerification"] as const) {
    if (!Object.hasOwn(parsed.data, key)) continue;
    const raw = parsed.data[key];
    if (!raw.trim()) {
      parsed.data[key] = "";
      continue;
    }
    const token = extractVerificationToken(raw);
    if (!token) {
      return NextResponse.json({ error: "That search-engine verification code looks invalid. Paste the code or the full meta tag." }, { status: 422 });
    }
    parsed.data[key] = token;
  }

  const { logoUrl, faviconUrl } = parsed.data;
  if ([logoUrl, faviconUrl].some((value) => value && !isCloudinaryImageUrl(value))) {
    return NextResponse.json({ error: "Upload the logo and favicon to Cloudinary" }, { status: 422 });
  }
  if (Object.hasOwn(parsed.data, HOME_HERO_KEY) && !parseHeroSlides(parsed.data[HOME_HERO_KEY])) {
    return NextResponse.json({ error: "Hero slides require valid Cloudinary images and image descriptions." }, { status: 422 });
  }

  // Upsert each setting
  try {
    await Promise.all(
      Object.entries(parsed.data).map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );
  } catch (error) {
    console.error("[admin/settings] Failed to save settings:", error);
    return NextResponse.json({ error: "Could not save settings to database." }, { status: 500 });
  }

  if (Object.hasOwn(parsed.data, "theme.config")) {
    revalidateTag("theme-config", { expire: 0 });
  }
  if (Object.keys(parsed.data).some((key) => key.startsWith("theme."))) {
    revalidatePath("/admin/theme");
  }

  revalidateTag("site-settings", { expire: 0 });
  revalidateTag("favicon", { expire: 0 });
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true });
}
