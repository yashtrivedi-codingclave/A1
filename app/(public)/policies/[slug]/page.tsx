import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cacheLife } from "next/cache";
import { getCachedPage } from "@/lib/cached";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCachedPage(slug);
  if (!page) return { title: "Page Not Found" };
  return { title: page.title };
}

export default async function PolicyPage({ params }: Props) {
  "use cache";
  cacheLife("days");
  const { slug } = await params;
  const page = await getCachedPage(slug);
  if (!page) notFound();

  return (
    <div className="min-h-screen">
      <div className="bg-[var(--navy-900)] py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h1 className="font-display text-3xl font-black text-white sm:text-4xl">{page.title}</h1>
          {page.updatedAt && (
            <p className="mt-2 text-white/50 text-sm">
              Last updated: {new Date(page.updatedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </p>
          )}
        </div>
      </div>

      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-12 prose prose-headings:font-display prose-headings:text-[var(--foreground)] text-[var(--muted-foreground)] leading-relaxed">
        {/* Rich text rendered safely — only plain HTML from our own DB */}
        <div dangerouslySetInnerHTML={{ __html: page.richText ?? "" }} />
      </article>
    </div>
  );
}
