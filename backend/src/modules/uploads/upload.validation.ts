import { z } from "zod";

export const UPLOAD_FOLDERS = ["products", "categories", "doctors"] as const;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const uploadImageBodySchema = z.object({
  folder: z
    .enum(UPLOAD_FOLDERS, { message: "Folder must be products, categories or doctors" })
    .default("products"),
});

export const deleteImageSchema = z.object({
  publicId: z.string().trim().min(1, "publicId is required").max(300),
});

export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];
export type DeleteImageBody = z.infer<typeof deleteImageSchema>;
