import { NotFoundError } from './not-found.error';
import { ValidationError } from './validation.error';
import { UnauthorizedError } from './unauthorized.error';
import { ForbiddenError } from './forbidden.error';

export function isNotFoundError(e: unknown): e is NotFoundError {
  return e instanceof NotFoundError;
}

export function isValidationError(e: unknown): e is ValidationError {
  return e instanceof ValidationError;
}

export function isUnauthorizedError(e: unknown): e is UnauthorizedError {
  return e instanceof UnauthorizedError;
}

export function isForbiddenError(e: unknown): e is ForbiddenError {
  return e instanceof ForbiddenError;
}

const TITLE_BY_STATUS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
};

export function errorTitleForStatus(statusCode: number): string {
  return TITLE_BY_STATUS[statusCode] ?? 'Error';
}
