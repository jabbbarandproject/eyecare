import { env } from "./env.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Paddle Billing configuration.
 * Card checkout is available only when both the server API key and the
 * client-side token are set; webhooks additionally need the endpoint secret.
 */
export const isPaddleConfigured = Boolean(env.PADDLE_API_KEY && env.PADDLE_CLIENT_TOKEN);

export const paddleApiBase =
  env.PADDLE_ENVIRONMENT === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";

/** What the storefront needs to initialise Paddle.js (all safe to expose). */
export function paddlePublicConfig() {
  return {
    enabled: isPaddleConfigured,
    environment: env.PADDLE_ENVIRONMENT,
    clientToken: isPaddleConfigured ? env.PADDLE_CLIENT_TOKEN! : null,
    currency: env.PADDLE_CURRENCY,
  };
}

interface PaddleErrorBody {
  error?: { code?: string; detail?: string };
}

/** Calls the Paddle REST API and returns its `data` field. */
export async function paddleRequest<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown,
): Promise<T> {
  if (!env.PADDLE_API_KEY) {
    throw new ApiError(503, "Card payments are not configured yet.");
  }

  const response = await fetch(`${paddleApiBase}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.PADDLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as { data?: T } & PaddleErrorBody;

  if (!response.ok) {
    const detail = payload.error?.detail || payload.error?.code || `HTTP ${response.status}`;
    console.error(`[paddle] ${method} ${path} failed: ${detail}`);
    throw new ApiError(502, "The payment provider could not start the payment. Please try again.");
  }

  return payload.data as T;
}
