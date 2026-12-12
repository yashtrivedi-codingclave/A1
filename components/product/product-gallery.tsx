"use client";

import Image from "next/image";
import { useState } from "react";
import { storefrontImages } from "@/lib/storefront-images";

export function ProductGallery({ images, title, isNewArrival }: {
  images: { url: string; alt?: string | null }[];
  title: string;
  isNewArrival: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const image = images[selected] ?? images[0];
  return (
    <section aria-label="Product photos" className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-lg)] bg-[var(--silver-100)]">
        {image ? (
          <Image src={image.url} alt={image.alt ?? title} fill sizes="(max-width:768px) 100vw, 50vw"
            className="object-contain" loading="eager" fetchPriority={selected === 0 ? "high" : "auto"} />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <Image src={storefrontImages.placeholder} alt="" width={96} height={96} unoptimized className="opacity-20" />
          </div>
        )}
        {isNewArrival && (
          <span className="absolute left-3 top-3 rounded bg-[var(--navy-900)] px-2 py-1 text-xs font-bold uppercase text-white">
            New Arrival
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((item, index) => (
            <button key={item.url} type="button" aria-label={`Show product photo ${index + 1}`} aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className="relative size-16 shrink-0 overflow-hidden rounded-lg border-2 border-transparent bg-[var(--silver-100)] aria-pressed:border-[var(--navy-900)]">
              <Image src={item.url} alt="" fill sizes="64px" className="object-contain" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
