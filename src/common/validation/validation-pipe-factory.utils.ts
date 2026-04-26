import { ValidationError } from 'class-validator';
import { ValidationError as AppValidationError } from '../errors/validation.error';

function collectValidationMessages(errors: ValidationError[]): string[] {
  const out: string[] = [];
  for (const e of errors) {
    if (e.constraints) {
      out.push(...Object.values(e.constraints));
    }
    if (e.children?.length) {
      out.push(...collectValidationMessages(e.children));
    }
  }
  return out;
}

export function buildValidationException(
  errors: ValidationError[],
): AppValidationError {
  const text =
    collectValidationMessages(errors).join('; ') || 'Validation failed';
  return new AppValidationError(text);
}
