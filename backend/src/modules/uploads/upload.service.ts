import type { UploadApiResponse } from "cloudinary";
import {
  cloudinary,
  cloudinaryFolder,
  isCloudinaryConfigured,
} from "../../config/cloudinary.js";
import { ApiError } from "../../utils/ApiError.js";
import type { UploadFolder } from "./upload.validation.js";

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export function assertCloudinaryConfigured() {
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      "Image uploads are not configured. Add Cloudinary credentials to the backend .env.",
    );
  }
}

/** Only assets inside our own root folder may be deleted through the API. */
export function isOwnPublicId(publicId: string) {
  return publicId.startsWith(`${cloudinaryFolder}/`);
}

function describeError(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Unknown error";
}

export function uploadImage(buffer: Buffer, folder: UploadFolder): Promise<UploadedImage> {
  assertCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `${cloudinaryFolder}/${folder}`, resource_type: "image" },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          reject(
            new ApiError(502, `Image upload to Cloudinary failed: ${describeError(error)}`),
          );
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      },
    );
    stream.end(buffer);
  });
}

export async function deleteImage(publicId: string) {
  assertCloudinaryConfigured();

  if (!isOwnPublicId(publicId)) {
    throw ApiError.badRequest(`Only images inside the "${cloudinaryFolder}/" folder can be deleted`);
  }

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (error) {
    throw new ApiError(502, `Deleting the image from Cloudinary failed: ${describeError(error)}`);
  }
}

/**
 * Best-effort cleanup used by the catalog services: never throws, only logs.
 * Skips empty values, foreign public ids and runs only when Cloudinary is set up.
 */
export async function destroyImagesQuietly(publicIds: (string | null | undefined)[]) {
  const ids = [...new Set(publicIds.filter((id): id is string => Boolean(id)))].filter(
    isOwnPublicId,
  );
  if (ids.length === 0) return;

  if (!isCloudinaryConfigured) {
    console.warn(
      `[cloudinary] Not configured; skipped deleting ${ids.length} image(s): ${ids.join(", ")}`,
    );
    return;
  }

  await Promise.all(
    ids.map(async (id) => {
      try {
        await cloudinary.uploader.destroy(id, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.warn(`[cloudinary] Failed to delete image ${id}: ${describeError(error)}`);
      }
    }),
  );
}
