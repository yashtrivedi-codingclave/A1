"use client";
import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReserveModal } from "./reserve-modal";

interface ReserveButtonProps {
  productId: string;
  productTitle: string;
  isFeatured: boolean;
}

export function ReserveButton({ productId, productTitle, isFeatured }: ReserveButtonProps) {
  const [open, setOpen] = useState(false);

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
