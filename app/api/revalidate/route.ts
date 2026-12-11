import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

const SECRET = process.env.REVALIDATE_SECRET ?? "a1liq-revalidate";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  if (searchParams.get("secret") !== SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tag = searchParams.get("tag");
  if (tag) {
    revalidateTag(tag, "hours");
    return NextResponse.json({ revalidated: true, tag });
  }

  // Revalidate everything
  revalidatePath("/", "layout");
  revalidateTag("categories", "hours");
  revalidateTag("products", "hours");
  return NextResponse.json({ revalidated: true, scope: "all" });
}
