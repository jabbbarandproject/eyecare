import { z } from "zod";

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  frameShape: z.string().trim().max(60).optional(),
  gender: z.string().trim().max(30).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z
    .enum(["popularity", "price-asc", "price-desc", "rating", "newest"])
    .optional(),
  featured: z.enum(["true", "false"]).optional(),
});

export const adminProductQuerySchema = productQuerySchema.extend({
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
});

export const productImageSchema = z.object({
  url: z.string().trim().url("Enter a valid image URL").max(500),
  // Cloudinary public id returned by POST /admin/uploads/image (omit for external URLs).
  publicId: z.string().trim().max(300).nullable().optional(),
  alt: z.string().trim().max(200).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const createProductSchema = z.object({
  sku: z.string().trim().max(60).optional(),
  name: z.string().trim().min(1, "Name is required").max(200),
  slug: z.string().trim().max(200).optional(),
  description: z.string().trim().min(1, "Description is required").max(10000),
  categoryId: z.string().trim().min(1, "Category is required"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  // null clears an existing compare-at (sale) price.
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  frameShape: z.string().trim().max(60).optional(),
  gender: z.string().trim().max(30).optional(),
  material: z.string().trim().max(120).optional(),
  lensType: z.string().trim().max(120).optional(),
  size: z.string().trim().max(120).optional(),
  colorway: z.string().trim().max(120).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  popularity: z.coerce.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional(),
  images: z.array(productImageSchema).max(10).optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type ProductQuery = z.infer<typeof productQuerySchema>;
export type AdminProductQuery = z.infer<typeof adminProductQuerySchema>;
export type CreateProductBody = z.infer<typeof createProductSchema>;
export type UpdateProductBody = z.infer<typeof updateProductSchema>;
