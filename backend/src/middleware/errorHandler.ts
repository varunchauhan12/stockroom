import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ErrorResponse } from '@stockroom/shared';
import { ApiError } from '../errors.ts';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.path} does not exist`));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    const body: ErrorResponse = {
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
    };
    res.status(error.status).json(body);
    return;
  }

  // Malformed JSON body, raised by express.json().
  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    const body: ErrorResponse = { error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' } };
    res.status(400).json(body);
    return;
  }

  console.error('[stockroom] Unhandled error:', error);
  const body: ErrorResponse = { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } };
  res.status(500).json(body);
};
