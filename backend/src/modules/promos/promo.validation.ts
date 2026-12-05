import { z } from "zod";

export const createPromoSchema = z.object({
  code: z.string().trim().min(2, "Code is required").max(50),
  description: z.string().trim().max(300).optional(),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.coerce.number().positive("Value must be greater than 0"),
  minSubtotal: z.coerce.number().nonnegative().optional(),
  maxDiscount: z.coerce.number().positive().optional(),
  startsAt: z.string().trim().datetime({ offset: true }).optional(),
  expiresAt: z.string().trim().datetime({ offset: true }).optional(),
  usageLimit: z.coerce.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

export const updatePromoSchema = createPromoSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const validatePromoSchema = z.object({
  code: z.string().trim().min(1, "Promo code is required").max(50),
  subtotal: z.coerce.number().nonnegative("Subtotal cannot be negative"),
});

export type CreatePromoBody = z.infer<typeof createPromoSchema>;
export type UpdatePromoBody = z.infer<typeof updatePromoSchema>;
export type ValidatePromoBody = z.infer<typeof validatePromoSchema>;
