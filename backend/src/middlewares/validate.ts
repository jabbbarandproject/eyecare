import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/ApiError.js";

type ValidationSource = "body" | "query" | "params";

function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string[]> = {};

  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "root";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }

  return errors;
}

/**
 * Validates and sanitises a request part with Zod.
 * Parsed data is stored on `req.validated[source]`; the body is also replaced
 * so controllers can keep using `req.body`.
 */
export const validate =
  (schema: ZodType, source: ValidationSource = "body"): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(
        ApiError.unprocessable("Validation failed", toFieldErrors(result.error.issues)),
      );
    }

    req.validated = { ...(req.validated ?? {}), [source]: result.data };

    if (source === "body") {
      req.body = result.data;
    }

    next();
  };
