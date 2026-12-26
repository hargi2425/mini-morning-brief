import type { ErrorRequestHandler, RequestHandler } from 'express';
import { z } from 'zod';

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const appError = toAppError(error);
  if (appError.status >= 500) console.error(error);
  const { code, message, details } = appError;
  res.status(appError.status).json({ error: { code, message, details } });
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof z.ZodError) {
    const message = error.issues.map((issue) => issue.message).join('; ');
    return new AppError(400, 'VALIDATION_ERROR', message);
  }
  // express.json() marks malformed request bodies with this type.
  if ((error as { type?: string }).type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  const status = (error as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    return new AppError(status, 'BAD_REQUEST', 'The request could not be read');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
}
