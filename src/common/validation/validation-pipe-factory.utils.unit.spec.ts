import { describe, expect, it } from 'vitest';
import { buildValidationException } from './validation-pipe-factory.utils';
import { ValidationError as CV } from 'class-validator';

describe('buildValidationException', () => {
  it('builds from constraints', () => {
    const err = new CV();
    err.constraints = { isNotEmpty: 'must' };
    const ex = buildValidationException([err]);
    expect(ex.message).toBe('must');
  });

  it('collects from nested children', () => {
    const child = new CV();
    child.property = 'x';
    child.constraints = { min: 'too small' };
    const err = new CV();
    err.children = [child];
    const ex = buildValidationException([err]);
    expect(ex.message).toContain('too small');
  });

  it('defaults message when empty', () => {
    const ex = buildValidationException([]);
    expect(ex.message).toBe('Validation failed');
  });
});
