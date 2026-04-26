import { afterEach, describe, expect, it } from 'vitest';
import { isAuthMode } from './auth-mode';

describe('isAuthMode', () => {
  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('is false by default', () => {
    expect(isAuthMode()).toBe(false);
  });

  it('is true when TEST_MODE=auth', () => {
    process.env.TEST_MODE = 'auth';
    expect(isAuthMode()).toBe(true);
  });
});
