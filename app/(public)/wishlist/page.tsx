import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { SavedProducts } from "@/components/product/saved-products";

export const instant = false;

export const metadata: Metadata = {
  title: "Saved Items",
  description: "Products you saved for a future visit to A1 Liquidation & Bargain Outlet.",
};

export default function WishlistPage() {
  return (
    <div className="mx-auto min-h-[60vh] max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center gap-3">
        <Heart className="text-[var(--red-600)]" aria-hidden />
        <div>
          <h1 className="font-display text-3xl font-black">Saved Items</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Your saved list stays in this browser.</p>
        </div>
      </div>
      <SavedProducts />
    </div>
  );
}
