import { z } from "zod";

const dateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format");

const timeString = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour) format");

export const createAppointmentSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  date: dateString,
  time: timeString,
  serviceId: z.string().trim().min(1, "Service is required"),
  doctorId: z.string().trim().min(1).optional(),
  reason: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const trackAppointmentQuerySchema = z.object({
  email: z.string().trim().email("Email is required to track this appointment"),
});

export const adminAppointmentQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z
    .enum(["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"])
    .optional(),
  search: z.string().trim().max(120).optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
  note: z.string().trim().max(500).optional(),
});

export type CreateAppointmentBody = z.infer<typeof createAppointmentSchema>;
export type AdminAppointmentQuery = z.infer<typeof adminAppointmentQuerySchema>;
export type UpdateAppointmentStatusBody = z.infer<
  typeof updateAppointmentStatusSchema
>;
