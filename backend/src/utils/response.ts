import type { Response } from "express";

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Recursively converts Prisma Decimal values into numbers and Date objects into
 * ISO strings so the API always returns clean JSON.
 */
export function serialize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);

  if (typeof value === "object") {
    const decimalLike = value as { toNumber?: () => number };
    if (typeof decimalLike.toNumber === "function") {
      const number = decimalLike.toNumber();
      if (!Number.isNaN(number)) return number;
    }

    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      result[key] = serialize(nested);
    }
    return result;
  }

  return value;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  meta?: PaginationMeta | Record<string, unknown>,
  statusCode = 200,
): Response {
  return res.status(statusCode).json({
    success: true,
    data: serialize(data),
    ...(meta ? { meta: serialize(meta) } : {}),
  });
}

export function sendCreated<T>(res: Response, data: T): Response {
  return sendSuccess(res, data, undefined, 201);
}

export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}
