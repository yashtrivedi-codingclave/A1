"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Copy, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { useDuplicateAdminProductMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

export function ProductDuplicateBtn({ productId }: { productId: string }) {
  const router = useRouter();
  const [duplicateProduct, { isLoading: loading }] = useDuplicateAdminProductMutation();
  const [error, setError] = useState<string | null>(null);

  async function duplicate() {
    setError(null);
    try {
      const data = await duplicateProduct(productId).unwrap();
      toast.success("Product duplicated!");
      router.push(`/admin/products/${data.id}`);
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Could not duplicate product.");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
    <Button variant="outline" size="sm" onClick={duplicate} disabled={loading}>
      {loading ? (
        <><Loader2 size={14} className="animate-spin" /> Duplicating…</>
      ) : (
        <><Copy size={14} /> Duplicate</>
      )}
    </Button>
    {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
