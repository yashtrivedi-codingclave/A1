import { config } from "dotenv";
config({ path: ".env.local" });
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const imgPath = process.argv[2];
const publicId = process.argv[3];

if (!imgPath || !publicId) {
  console.error("Usage: npx tsx scripts/upload-screenshot.ts <imagePath> <publicId>");
  process.exit(1);
}

async function main() {
  try {
    const result = await cloudinary.uploader.upload(imgPath, {
      folder: "a1liquidation/products",
      public_id: publicId,
      overwrite: true,
      resource_type: "image",
    });
    console.log(result.secure_url);
  } catch (err: any) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

main();
