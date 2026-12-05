/**
 * Operational error with an HTTP status code.
 * Thrown from services/controllers and translated by the global error handler.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly errors?: unknown;
  readonly isOperational = true;

  constructor(statusCode: number, message: string, errors?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = "Bad request", errors?: unknown) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = "Authentication required") {
    return new ApiError(401, message);
  }

  static forbidden(message = "You do not have permission to perform this action") {
    return new ApiError(403, message);
  }

  static notFound(message = "Resource not found") {
    return new ApiError(404, message);
  }

  static conflict(message = "Resource already exists", errors?: unknown) {
    return new ApiError(409, message, errors);
  }

  static unprocessable(message = "Validation failed", errors?: unknown) {
    return new ApiError(422, message, errors);
  }

  static tooManyRequests(message = "Too many requests") {
    return new ApiError(429, message);
  }

  static internal(message = "Internal server error") {
    return new ApiError(500, message);
  }
}
