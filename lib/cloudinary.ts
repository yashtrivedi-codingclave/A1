import { v2 as cloudinary } from "cloudinary";
import { isCloudinaryImageUrl } from "./storefront-images";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

export const MAX_REMOTE_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif", "gif"];

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  // Block RFC1918, loopback, and link-local IPv4 ranges
  if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
    return true;
  }
  return false;
}

export async function uploadToCloudinary(
  buffer: Buffer,
  options: { folder?: string; filename?: string; imageFormats?: string[] }
): Promise<{ url: string; publicId: string }> {
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error("CLOUDINARY_CLOUD_NAME is not configured");
  }

  return new Promise((resolve, reject) => {
    const baseName = options.filename
      ? options.filename.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_")
      : undefined;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder ?? "a1liquidation",
        public_id: baseName,
        resource_type: options.imageFormats ? "image" : "auto",
        allowed_formats: options.imageFormats,
        overwrite: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("No upload result from Cloudinary"));
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Downloads a remote http(s) image URL safely and uploads it to Cloudinary.
 * Existing Cloudinary URLs are returned as-is without re-uploading.
 */
export async function uploadImageUrlToCloudinary(
  rawUrl: string,
  options?: { folder?: string; filenameHint?: string },
): Promise<string> {
  const trimmed = rawUrl.trim();
  if (isCloudinaryImageUrl(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid image URL: ${trimmed}`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsupported URL protocol for image: ${parsed.protocol}`);
  }
  if (isBlockedHostname(parsed.hostname)) {
    throw new Error("Private/local image URLs are not allowed.");
  }

  const res = await fetch(parsed.toString(), {
    signal: AbortSignal.timeout(12_000),
    headers: {
      "User-Agent": "A1LiquidationImporter/1.0 (+https://us-neon-ten.vercel.app)",
      Accept: "image/*,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`Image fetch failed (${res.status}) for ${trimmed}`);
  }

  const contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType && !contentType.startsWith("image/") && !contentType.includes("octet-stream")) {
    throw new Error(`URL did not return an image (${contentType})`);
  }

  const contentLength = Number(res.headers.get("content-length") ?? "0");
  if (contentLength > MAX_REMOTE_IMAGE_BYTES) {
    throw new Error(`Remote image exceeds 10 MB limit (${trimmed})`);
  }

  const arrayBuffer = await res.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error(`Remote image was empty (${trimmed})`);
  }
  if (arrayBuffer.byteLength > MAX_REMOTE_IMAGE_BYTES) {
    throw new Error(`Remote image exceeds 10 MB limit (${trimmed})`);
  }

  const pathPart = parsed.pathname.split("/").filter(Boolean).pop() ?? options?.filenameHint ?? "product-image";
  const uploaded = await uploadToCloudinary(Buffer.from(arrayBuffer), {
    folder: options?.folder ?? "a1liquidation/products",
    filename: pathPart,
    imageFormats: ALLOWED_IMAGE_FORMATS,
  });

  return uploaded.url;
}
