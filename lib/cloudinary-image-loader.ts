"use client";

import type { ImageLoaderProps } from "next/image";
import { cloudinarySrc, isCloudinaryImageUrl } from "./storefront-images";

export default function cloudinaryImageLoader({ src, width, quality }: ImageLoaderProps) {
  const cloudinaryUrl = isCloudinaryImageUrl(src) ? src : cloudinarySrc(src);
  return cloudinaryUrl.replace("/image/upload/", `/image/upload/f_auto,c_limit,w_${width},q_${quality ?? "auto"}/`);
}
