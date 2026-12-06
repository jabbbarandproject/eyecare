import { z } from "zod";

export const startPaymentSchema = z.object({
  email: z.string().trim().email("Enter the email used for this order"),
});

export type StartPaymentBody = z.infer<typeof startPaymentSchema>;
