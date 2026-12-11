const storefront = "https://res.cloudinary.com/pjszdkk9/image/upload";

export const storefrontImages = {
  logo: `${storefront}/v1796983870/a1liquidation/storefront/logo.jpg`,
  placeholder: `${storefront}/v1796983888/a1liquidation/storefront/placeholder-product.svg`,
  social: `${storefront}/f_png/v1796983888/a1liquidation/storefront/og-default.png`,
  favicon: `${storefront}/v1796992621/a1liquidation/storefront/favicon-from-logo.png`,
};

export function isCloudinaryImageUrl(value: string | null | undefined): value is string {
  return !!value && /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/[^\s]+$/.test(value);
}

/** Returns a Cloudinary image URL, or the Cloudinary fallback when the source is local or missing. */
export function cloudinarySrc(
  value: string | null | undefined,
  fallback: string = storefrontImages.placeholder,
): string {
  return isCloudinaryImageUrl(value) ? value : fallback;
}

export function cloudinarySrcOrNull(value: string | null | undefined): string | null {
  return isCloudinaryImageUrl(value) ? value : null;
}

/** Square PNG favicon derived from a Cloudinary logo or icon URL. */
export function cloudinaryFaviconUrl(source: string, size = 64): string {
  if (!isCloudinaryImageUrl(source)) return source;
  return source.replace(
    "/image/upload/",
    `/image/upload/c_pad,w_${size},h_${size},b_rgb:ffffff,f_png/`,
  );
}

export function resolveBrandLogo(logoUrl?: string | null): string {
  return isCloudinaryImageUrl(logoUrl) ? logoUrl : storefrontImages.logo;
}

export function resolveBrandFavicon(logoUrl?: string | null, faviconUrl?: string | null): string {
  const logo = resolveBrandLogo(logoUrl);
  if (isCloudinaryImageUrl(faviconUrl) && faviconUrl !== logo && faviconUrl !== storefrontImages.logo) {
    return faviconUrl;
  }
  if (isCloudinaryImageUrl(logoUrl)) return logoUrl;
  return storefrontImages.favicon;
}
