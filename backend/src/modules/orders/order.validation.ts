import { z } from "zod";

export const orderItemSchema = z.object({
  productId: z.string().trim().min(1, "Product is required"),
  qty: z.coerce.number().int().positive().max(99),
});

export const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  address: z.string().trim().min(1, "Address is required").max(300),
  city: z.string().trim().min(1, "City is required").max(120),
  zip: z.string().trim().min(1, "ZIP / postal code is required").max(20),
  country: z.string().trim().min(1).max(120).default("United States"),
});

export const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, "Cart is empty").max(50),
  shippingAddress: shippingAddressSchema,
  paymentMethod: z
    .enum(["CARD", "COD", "card", "cod"])
    .transform((value) => value.toUpperCase() as "CARD" | "COD")
    .default("COD"),
  promoCode: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const myOrdersQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const trackOrderQuerySchema = z.object({
  email: z.string().trim().email("Email is required to track this order"),
});

export const adminOrderQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z
    .enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  search: z.string().trim().max(120).optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
    "REFUNDED",
  ]),
  note: z.string().trim().max(500).optional(),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]),
});

export type CreateOrderBody = z.infer<typeof createOrderSchema>;
export type MyOrdersQuery = z.infer<typeof myOrdersQuerySchema>;
export type AdminOrderQuery = z.infer<typeof adminOrderQuerySchema>;
export type UpdateOrderStatusBody = z.infer<typeof updateOrderStatusSchema>;
export type UpdatePaymentStatusBody = z.infer<typeof updatePaymentStatusSchema>;
