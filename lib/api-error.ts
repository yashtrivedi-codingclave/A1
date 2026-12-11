export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error !== "object" || error === null) return fallback;

  if ("data" in error && typeof error.data === "object" && error.data !== null) {
    const data = error.data as { error?: unknown; message?: unknown };
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
  }

  if ("message" in error && typeof error.message === "string") return error.message;
  return fallback;
}
