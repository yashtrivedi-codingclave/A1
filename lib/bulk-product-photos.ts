export const MAX_PRODUCT_PHOTO_BYTES = 4 * 1024 * 1024;

type Retailer = "home-depot" | "costco";

export type ProductPhotoKey = {
  retailer: Retailer;
  identifier: string;
};

export type ProductPhotoPreview = {
  name: string;
  state: "ready" | "covered" | "blocked";
  message: string;
  listings?: number;
  missing?: number;
  title?: string;
};

export function photoKeysFromFilename(filename: string): ProductPhotoKey[] {
  const match = /^(?:(hd|home[-_ ]depot|costco)[-_ ]+)?(\d{6,10})\.(jpe?g|png|webp|avif)$/i.exec(filename);
  if (!match) return [];

  const [, prefix, identifier] = match;
  const choices: ProductPhotoKey[] = [];
  const store = prefix?.toLowerCase();
  if (store !== "costco" && (identifier.length === 6 || identifier.length === 10)) {
    choices.push({ retailer: "home-depot", identifier });
  }
  if ((!store || store === "costco") && identifier.length <= 8) {
    choices.push({ retailer: "costco", identifier });
  }
  return choices;
}

export function photoSlugPrefix({ retailer, identifier }: ProductPhotoKey) {
  return `${retailer}-${identifier}-`;
}
