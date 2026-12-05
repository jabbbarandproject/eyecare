import { z } from "zod";

export const updateSettingsSchema = z.object({
  settings: z
    .record(z.string().min(1).max(100), z.unknown())
    .refine((settings) => Object.keys(settings).length > 0, {
      message: "Provide at least one setting",
    }),
});

export type UpdateSettingsBody = z.infer<typeof updateSettingsSchema>;
