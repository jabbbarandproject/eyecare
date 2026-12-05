import { z } from "zod";

export const createContactMessageSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  subject: z.string().trim().max(200).optional(),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(5000),
});

export const adminMessageQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.enum(["NEW", "READ", "REPLIED"]).optional(),
  search: z.string().trim().max(120).optional(),
});

export const updateMessageStatusSchema = z.object({
  status: z.enum(["NEW", "READ", "REPLIED"]),
});

export type CreateContactMessageBody = z.infer<typeof createContactMessageSchema>;
export type AdminMessageQuery = z.infer<typeof adminMessageQuerySchema>;
export type UpdateMessageStatusBody = z.infer<typeof updateMessageStatusSchema>;
