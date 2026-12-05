import { z } from "zod";

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(120).optional(),
  role: z.enum(["ADMIN", "STAFF", "CUSTOMER"]).optional(),
  isActive: z.enum(["true", "false"]).optional(),
});

export const updateUserSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(30).optional(),
    role: z.enum(["ADMIN", "STAFF", "CUSTOMER"]).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;
export type UpdateUserBody = z.infer<typeof updateUserSchema>;
