import { z } from "zod";

export const createDoctorSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  slug: z.string().trim().max(160).optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  specialties: z.array(z.string().trim().min(1).max(120)).min(1, "Add at least one specialty"),
  credentials: z.string().trim().min(1, "Credentials are required").max(2000),
  bio: z.string().trim().min(1, "Bio is required").max(5000),
  // null or "" clears the photo.
  photoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || /^https?:\/\//i.test(value), "Enter a valid photo URL")
    .nullable()
    .optional(),
  // Cloudinary public id returned by POST /admin/uploads/image (folder "doctors").
  photoPublicId: z.string().trim().max(300).nullable().optional(),
  isActive: z.boolean().optional(),
  isBookable: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateDoctorSchema = createDoctorSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateDoctorBody = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorBody = z.infer<typeof updateDoctorSchema>;
