export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;

    // Maintains proper stack trace
    Error.captureStackTrace(this, this.constructor);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// Common error factory helpers
export const Errors = {
  notFound: (resource: string) =>
    new AppError(`${resource} not found`, 404, 'NOT_FOUND'),

  unauthorized: (msg = 'Unauthorized') =>
    new AppError(msg, 401, 'UNAUTHORIZED'),

  forbidden: (msg = 'Forbidden') =>
    new AppError(msg, 403, 'FORBIDDEN'),

  badRequest: (msg: string) =>
    new AppError(msg, 400, 'BAD_REQUEST'),

  conflict: (msg: string) =>
    new AppError(msg, 409, 'CONFLICT'),

  tooManyRequests: (msg = 'Too many requests') =>
    new AppError(msg, 429, 'TOO_MANY_REQUESTS'),
};
