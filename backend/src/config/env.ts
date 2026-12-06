import "dotenv/config";
import { z } from "zod";

/**
 * Validates every environment variable the API depends on at startup.
 * If anything is missing or malformed the process exits immediately with a
 * readable report instead of failing later at runtime.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  COOKIE_NAME: z.string().default("lumen_token"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),

  CLIENT_URL: z.string().default("http://localhost:5173"),

  // Cloudinary (image uploads). Optional so the API still boots without them;
  // upload endpoints answer 503 until all three credentials are set.
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
  CLOUDINARY_API_KEY: z.string().trim().optional(),
  CLOUDINARY_API_SECRET: z.string().trim().optional(),
  CLOUDINARY_FOLDER: z
    .string()
    .trim()
    .min(1)
    .default("lumen-eyecare")
    .transform((folder) => folder.replace(/^\/+|\/+$/g, "")),

  // Paddle Billing (card payments). Optional: card checkout stays off until
  // the API key and client-side token are set. Sandbox and live keys differ.
  PADDLE_ENVIRONMENT: z.enum(["sandbox", "production"]).default("sandbox"),
  PADDLE_API_KEY: z.string().trim().optional(),
  PADDLE_CLIENT_TOKEN: z.string().trim().optional(),
  PADDLE_WEBHOOK_SECRET: z.string().trim().optional(),
  PADDLE_CURRENCY: z
    .string()
    .trim()
    .length(3)
    .default("USD")
    .transform((code) => code.toUpperCase()),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("\n❌ Invalid environment variables:\n");
  console.error(parsed.error.flatten().fieldErrors);
  console.error("\nCheck your .env file against .env.example.\n");
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";

/** Comma-separated CLIENT_URL values turned into a clean array. */
export const allowedOrigins = env.CLIENT_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
