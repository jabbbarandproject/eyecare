import { z } from "zod";

export const createServiceSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  slug: z.string().trim().max(160).optional(),
  icon: z.string().trim().max(20).optional(),
  shortBlurb: z.string().trim().min(1, "Short blurb is required").max(300),
  description: z.string().trim().min(1, "Description is required").max(5000),
  duration: z.string().trim().min(1, "Duration is required").max(60),
  priceFrom: z.coerce.number().nonnegative("Price cannot be negative"),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateServiceSchema = createServiceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateServiceBody = z.infer<typeof createServiceSchema>;
export type UpdateServiceBody = z.infer<typeof updateServiceSchema>;
