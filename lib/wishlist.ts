export interface SavedProduct {
  id: string;
  slug: string;
  title: string;
  a1Price: number;
  retailPrice?: number | null;
  brand?: string | null;
  condition?: string | null;
  qty?: number;
  isNewArrival?: boolean;
  isClearance?: boolean;
  images?: { url: string; alt?: string | null }[];
}

const STORAGE_KEY = "a1-saved-products-v1";
export const WISHLIST_EVENT = "a1-wishlist-change";

export function readWishlist(): SavedProduct[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((item): item is SavedProduct =>
      Boolean(item && typeof item.id === "string" && typeof item.slug === "string" && typeof item.title === "string")
    );
  } catch {
    return [];
  }
}

export function writeWishlist(items: SavedProduct[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(WISHLIST_EVENT));
}
