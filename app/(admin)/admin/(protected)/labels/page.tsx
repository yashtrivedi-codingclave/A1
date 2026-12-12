import { LabelMaker } from "@/components/labels/label-maker";

export const instant = false;

export default function AdminLabelsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-black">Print Labels</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          2″ × 1″ price labels on 8.5″ × 11″ paper (4 × 10 = 40 per sheet). Pick products from your catalogue, or upload an Excel sheet for items that are not on the website.
        </p>
      </div>
      <LabelMaker />
    </div>
  );
}
