const storefront = "https://res.cloudinary.com/pjszdkk9/image/upload";

export const storefrontImages = {
  logo: `${storefront}/v1796983870/a1liquidation/storefront/logo.jpg`,
  placeholder: `${storefront}/v1796983888/a1liquidation/storefront/placeholder-product.svg`,
  social: `${storefront}/f_png/v1796983888/a1liquidation/storefront/og-default.png`,
  favicon: `${storefront}/v1796983869/a1liquidation/storefront/favicon.ico`,
};

export function isCloudinaryImageUrl(value: string | null | undefined): value is string {
  return !!value && /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/[^\s]+$/.test(value);
}
