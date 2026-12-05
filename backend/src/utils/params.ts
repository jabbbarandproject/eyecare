import type { Request } from "express";
import { ApiError } from "./ApiError.js";

/**
 * Reads a single-value route parameter.
 *
 * Express 5 types params as `string | string[]` because of wildcard routes.
 * Every route in this API uses single-value params, so this helper narrows the
 * type and rejects missing values with a clear 400 error.
 */
export function getParam(req: Request, name: string): string {
  const value = req.params[name];

  if (typeof value === "string" && value.length > 0) return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];

  throw ApiError.badRequest(`Missing route parameter: ${name}`);
}
