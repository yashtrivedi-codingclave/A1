"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Copy, Loader2 } from "lucide-react";

export function ProductDuplicateBtn({ productId }: { productId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function duplicate() {
    setLoading(true);
    const res = await fetch(`/api/admin/products/${productId}/duplicate`, { method: "POST" });
    if (res.ok) {
      const data = await res.json() as { id: string };
      router.push(`/admin/products/${data.id}`);
    }
    setLoading(false);
  }

  return (
    <Button variant="outline" size="sm" onClick={duplicate} disabled={loading}>
      {loading ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}
      Duplicate
    </Button>
  );
}
