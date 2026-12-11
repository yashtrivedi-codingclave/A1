import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, Home, Phone } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-8xl font-black text-[var(--navy-200)] select-none">404</p>
      <h1 className="mt-4 font-display text-3xl font-black text-[var(--foreground)]">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-[var(--muted-foreground)]">
        That page doesn&apos;t exist — but great deals do. Head back and find something worth saving on.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="primary" size="lg" asChild>
          <Link href="/"><Home size={16} aria-hidden /> Back to Home</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/shop"><Search size={16} aria-hidden /> Browse Products</Link>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link href="/contact"><Phone size={16} aria-hidden /> Contact Us</Link>
        </Button>
      </div>
    </div>
  );
}
