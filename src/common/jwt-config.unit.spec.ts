import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import {
  getAccessJwtSecret,
  getAccessTokenTtl,
  getRefreshJwtSecret,
  getRefreshTokenTtl,
} from './jwt-config';

describe('jwt-config', () => {
  it('getAccessJwtSecret prefers JWT_SECRET_KEY', () => {
    const c = {
      get: vi.fn((k: string) => (k === 'JWT_SECRET_KEY' ? 'a' : undefined)),
    } as unknown as ConfigService;
    expect(getAccessJwtSecret(c)).toBe('a');
  });

  it('getAccessJwtSecret falls back to JWT_SECRET', () => {
    const c = {
      get: vi.fn((k: string) => (k === 'JWT_SECRET' ? 'b' : undefined)),
    } as unknown as ConfigService;
    expect(getAccessJwtSecret(c as ConfigService)).toBe('b');
  });

  it('getAccessJwtSecret throws when unset', () => {
    const c = { get: vi.fn() } as unknown as ConfigService;
    expect(() => getAccessJwtSecret(c)).toThrow();
  });

  it('getRefreshTokenTtl uses defaults', () => {
    const c = { get: vi.fn() } as unknown as ConfigService;
    expect(getRefreshTokenTtl(c)).toBe('7d');
    expect(getAccessTokenTtl(c)).toBe('15m');
  });

  it('getRefreshJwtSecret uses refresh keys', () => {
    const c = {
      get: vi.fn((k: string) => (k === 'JWT_SECRET_REFRESH_KEY' ? 'r' : undefined)),
    } as unknown as ConfigService;
    expect(getRefreshJwtSecret(c)).toBe('r');
  });

  it('getRefreshJwtSecret falls back to JWT_REFRESH_SECRET', () => {
    const c = {
      get: vi.fn((k: string) => (k === 'JWT_REFRESH_SECRET' ? 'f' : undefined)),
    } as unknown as ConfigService;
    expect(getRefreshJwtSecret(c)).toBe('f');
  });
});
