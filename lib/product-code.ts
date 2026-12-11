export const PRODUCT_CODE_PREFIX = "A1LB-";

export function normalizeProductCode(raw: string | null | undefined): string | null {
  const cleaned = raw?.trim().toUpperCase().replace(/\s+/g, "-");
  return cleaned ? cleaned.slice(0, 64) : null;
}

export function formatSequentialProductCode(num: number): string {
  return `${PRODUCT_CODE_PREFIX}${String(num).padStart(4, "0")}`;
}

export function findMaxSequentialNumber(codes: Array<string | null | undefined>): number {
  let max = 0;
  for (const code of codes) {
    if (!code) continue;
    const match = /^A1LB-(\d+)$/i.exec(code.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > max) max = parsed;
    }
  }
  return max;
}

/**
 * Creates a sequential unique code generator backed by a mutable set of already-used uppercase codes.
 */
export function createProductCodeAllocator(existingCodes: Array<string | null | undefined>) {
  const used = new Set<string>();
  for (const code of existingCodes) {
    const normalized = normalizeProductCode(code);
    if (normalized) used.add(normalized);
  }
  let nextNum = findMaxSequentialNumber(existingCodes) + 1;

  return {
    isTaken(code: string): boolean {
      const normalized = normalizeProductCode(code);
      return Boolean(normalized && used.has(normalized));
    },
    claim(preferred?: string | null): string | null {
      const normalized = normalizeProductCode(preferred);
      if (!normalized) return null;
      if (used.has(normalized)) return null;
      used.add(normalized);
      return normalized;
    },
    next(): string {
      while (true) {
        const candidate = formatSequentialProductCode(nextNum++);
        if (!used.has(candidate)) {
          used.add(candidate);
          return candidate;
        }
      }
    },
  };
}

