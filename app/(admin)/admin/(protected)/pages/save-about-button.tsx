"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SaveAboutButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" size="md" disabled={pending}>
      {pending ? (
        <><Loader2 size={14} className="animate-spin" /> Saving…</>
      ) : (
        "Save About Page"
      )}
    </Button>
  );
}

