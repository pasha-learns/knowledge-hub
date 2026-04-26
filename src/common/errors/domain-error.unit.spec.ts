import { describe, expect, it } from 'vitest';
import { ForbiddenError } from './forbidden.error';
import { NotFoundError } from './not-found.error';
import { UnauthorizedError } from './unauthorized.error';
import { ValidationError } from './validation.error';
import {
  errorTitleForStatus,
  isForbiddenError,
  isNotFoundError,
  isUnauthorizedError,
  isValidationError,
} from './domain-error';

describe('domain-error', () => {
  it('type guards', () => {
    expect(isNotFoundError(new NotFoundError())).toBe(true);
    expect(isNotFoundError(new Error())).toBe(false);
    expect(isValidationError(new ValidationError())).toBe(true);
    expect(isUnauthorizedError(new UnauthorizedError())).toBe(true);
    expect(isForbiddenError(new ForbiddenError())).toBe(true);
  });

  it('errorTitleForStatus maps known and default', () => {
    expect(errorTitleForStatus(404)).toBe('Not Found');
    expect(errorTitleForStatus(999)).toBe('Error');
  });
});
