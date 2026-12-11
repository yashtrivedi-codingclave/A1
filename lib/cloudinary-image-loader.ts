"use client";

import type { ImageLoaderProps } from "next/image";
import { isCloudinaryImageUrl } from "./storefront-images";

export default function cloudinaryImageLoader({ src, width, quality }: ImageLoaderProps) {
  if (!isCloudinaryImageUrl(src)) return src;
  return src.replace("/image/upload/", `/image/upload/f_auto,c_limit,w_${width},q_${quality ?? "auto"}/`);
}
