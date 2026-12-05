import type { ErrorRequestHandler, RequestHandler } from "express";
import { isProduction } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

interface PrismaLikeError {
  code?: string;
  meta?: { target?: string[] | string; field_name?: string };
  message?: string;
}

export const notFound: RequestHandler = (req, _res, next) =>
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else {
    const prismaError = err as PrismaLikeError;

    switch (prismaError.code) {
      case "P2002": {
        statusCode = 409;
        const target = Array.isArray(prismaError.meta?.target)
          ? prismaError.meta.target.join(", ")
          : prismaError.meta?.target;
        message = target
          ? `A record with this ${target} already exists`
          : "A record with these values already exists";
        break;
      }
      case "P2025":
        statusCode = 404;
        message = "Record not found";
        break;
      case "P2003":
        statusCode = 409;
        message = "This record is still referenced by other data";
        break;
      case "P2014":
        statusCode = 409;
        message = "This change would break a required relation";
        break;
      default: {
        if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
          statusCode = 401;
          message = "Invalid or expired token";
        } else if (err?.name === "SyntaxError" && err?.status === 400) {
          statusCode = 400;
          message = "Invalid JSON body";
        } else if (err?.type === "entity.too.large") {
          statusCode = 413;
          message = "Request body is too large";
        } else if (!isProduction && err instanceof Error) {
          message = err.message;
        }
        break;
      }
    }
  }

  if (!isProduction) {
    console.error("\n[error]", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};
