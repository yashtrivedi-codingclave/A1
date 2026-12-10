import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ABOUT_PAGE_TITLE, parseAboutContent } from "@/lib/about-content";
import { Button } from "@/components/ui/button";
import { saveAboutPage } from "./actions";

export const instant = false;

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const [{ saved }, page] = await Promise.all([
    searchParams,
    prisma.page.findUnique({ where: { slug: "about" } }).catch(() => null),
  ]);
  const content = parseAboutContent(page?.richText);

  const fieldClass = "w-full rounded border border-[var(--border)] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--navy-500)]";
  const labelClass = "text-sm font-semibold";

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-black">About Page</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Edit the public About page content and search metadata.</p>
      </div>

      {saved === "1" && <p role="status" className="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">About page saved.</p>}

      <form action={saveAboutPage} className="flex flex-col gap-5 rounded-xl border border-[var(--border)] bg-white p-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className={labelClass}>Page title</label>
          <input id="title" name="title" required maxLength={160} defaultValue={page?.title ?? ABOUT_PAGE_TITLE} className={fieldClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="intro" className={labelClass}>Introduction</label>
          <textarea id="intro" name="intro" rows={3} maxLength={1000} defaultValue={content.intro} className={fieldClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="story" className={labelClass}>Our story</label>
          <textarea id="story" name="story" rows={8} maxLength={8000} defaultValue={content.story} className={fieldClass} />
          <p className="text-xs text-[var(--muted-foreground)]">Separate paragraphs with a blank line.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tagline" className={labelClass}>Tagline</label>
          <input id="tagline" name="tagline" maxLength={300} defaultValue={content.tagline} className={fieldClass} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="teamHeading" className={labelClass}>Team section heading</label>
            <input id="teamHeading" name="teamHeading" maxLength={120} defaultValue={content.teamHeading} className={fieldClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="address" className={labelClass}>Store address</label>
            <input id="address" name="address" maxLength={300} defaultValue={content.address} className={fieldClass} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="teamText" className={labelClass}>Team information</label>
          <textarea id="teamText" name="teamText" rows={4} maxLength={4000} defaultValue={content.teamText} className={fieldClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="storeHours" className={labelClass}>Store hours</label>
          <textarea id="storeHours" name="storeHours" rows={3} maxLength={2000} placeholder="Monday–Saturday: 9 AM–7 PM" defaultValue={content.storeHours} className={fieldClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="inventoryNote" className={labelClass}>Inventory note</label>
          <textarea id="inventoryNote" name="inventoryNote" rows={4} maxLength={2000} defaultValue={content.inventoryNote} className={fieldClass} />
        </div>
        <div className="grid gap-5 border-t border-[var(--border)] pt-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seoTitle" className={labelClass}>SEO title</label>
            <input id="seoTitle" name="seoTitle" maxLength={160} defaultValue={page?.seoTitle ?? ""} className={fieldClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seoDesc" className={labelClass}>SEO description</label>
            <textarea id="seoDesc" name="seoDesc" rows={3} maxLength={320} defaultValue={page?.seoDesc ?? ""} className={fieldClass} />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="md">Save About Page</Button>
        </div>
      </form>
    </div>
  );
}
