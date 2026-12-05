import { z } from "zod";

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  // null or "" clears the image.
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || isHttpUrl(value), "Enter a valid image URL")
    .nullable()
    .optional(),
  // Cloudinary public id returned by POST /admin/uploads/image; null or "" clears it.
  imagePublicId: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateCategoryBody = z.infer<typeof createCategorySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategorySchema>;
