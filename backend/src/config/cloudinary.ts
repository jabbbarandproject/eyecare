import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

/** True only when all three Cloudinary credentials are present. */
export const isCloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** Root folder every upload lives under, e.g. "lumen-eyecare". */
export const cloudinaryFolder = env.CLOUDINARY_FOLDER;

export { cloudinary };
