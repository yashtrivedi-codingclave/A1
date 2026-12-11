import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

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
