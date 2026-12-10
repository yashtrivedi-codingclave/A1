"use client";
import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReserveModal } from "./reserve-modal";

interface ReserveButtonProps {
  productId: string;
  productTitle: string;
  isFeatured: boolean;
  availableQty: number;
}

export function ReserveButton({ productId, productTitle, isFeatured, availableQty }: ReserveButtonProps) {
  const [open, setOpen] = useState(false);

  if (availableQty <= 0) {
    return <Button variant="primary" size="lg" className="w-full" disabled>Out of Stock</Button>;
  }

  return (
    <>
      <Button variant="primary" size="lg" className="w-full" onClick={() => setOpen(true)}>
        <CalendarCheck size={16} aria-hidden />
        Reserve This Item — Free 24hr Hold
      </Button>

      {open && (
        <ReserveModal
          productId={productId}
          productTitle={productTitle}
          isFeatured={isFeatured}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
