"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { readWishlist, WISHLIST_EVENT, type SavedProduct } from "@/lib/wishlist";
import { Button } from "@/components/ui/button";

export function SavedProducts() {
  const [items, setItems] = useState<SavedProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => setItems(readWishlist());
    sync();
    setLoaded(true);
    window.addEventListener("storage", sync);
    window.addEventListener(WISHLIST_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(WISHLIST_EVENT, sync);
    };
  }, []);

  if (!loaded) return <div className="min-h-40" aria-busy="true" />;
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-white px-6 py-12 text-center">
        <p className="font-semibold">No saved items yet.</p>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Save a product to keep it handy for your next visit.</p>
        <Button variant="primary" size="md" className="mt-5" asChild>
          <Link href="/shop">Browse products</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {items.map((item) => <ProductCard key={item.id} product={item} />)}
    </div>
  );
}
