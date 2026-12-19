import type { ErrorCode, FieldError } from '@stockroom/shared';

/** An error that maps directly onto an API error response. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: FieldError[];

  constructor(status: number, code: ErrorCode, message: string, details?: FieldError[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static validation(details: FieldError[], message = 'Request validation failed'): ApiError {
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  static notFound(message: string): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message: string, details?: FieldError[]): ApiError {
    return new ApiError(409, 'CONFLICT', message, details);
  }
}
