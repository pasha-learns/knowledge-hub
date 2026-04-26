import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedError } from '../errors/unauthorized.error';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const jwt = { verify: vi.fn() };
  const reflector = { getAllAndOverride: vi.fn() };
  const config = {
    get: vi.fn((k: string) => (k === 'JWT_SECRET_KEY' ? 's' : undefined)),
  };

  let guard: JwtAuthGuard;

  const ctx = (req: { headers: { authorization?: string } }) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => req }),
    }) as any;

  beforeEach(async () => {
    vi.clearAllMocks();
    const m: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: Reflector, useValue: reflector },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    guard = m.get(JwtAuthGuard);
  });

  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('allows when not in auth mode', () => {
    expect(guard.canActivate(ctx({ headers: {} }))).toBe(true);
  });

  it('auth mode: missing header throws UnauthorizedError', () => {
    process.env.TEST_MODE = 'auth';
    reflector.getAllAndOverride.mockReturnValue(false);
    expect(() => guard.canActivate(ctx({ headers: {} }))).toThrow(
      UnauthorizedError,
    );
  });

  it('auth mode: public route bypasses', () => {
    process.env.TEST_MODE = 'auth';
    reflector.getAllAndOverride
      .mockReturnValueOnce(true)
      .mockReturnValue(true);
    expect(guard.canActivate(ctx({ headers: {} }))).toBe(true);
  });

  it('auth mode: valid bearer sets user', () => {
    process.env.TEST_MODE = 'auth';
    reflector.getAllAndOverride.mockReturnValue(false);
    jwt.verify.mockReturnValue({ userId: '1', role: 'admin' });
    const request: { headers: { authorization: string }; user?: unknown } = {
      headers: { authorization: 'Bearer t.ok' },
    };
    expect(guard.canActivate(ctx(request))).toBe(true);
    expect(request.user).toEqual({
      userId: '1',
      role: 'admin',
    });
  });

  it('auth mode: verify throws => UnauthorizedError', () => {
    process.env.TEST_MODE = 'auth';
    reflector.getAllAndOverride.mockReturnValue(false);
    jwt.verify.mockImplementation(() => {
      throw new Error('expired');
    });
    expect(() =>
      guard.canActivate(ctx({ headers: { authorization: 'Bearer bad' } })),
    ).toThrow(UnauthorizedError);
  });

  it('rethrows UnauthorizedError from verify', () => {
    process.env.TEST_MODE = 'auth';
    reflector.getAllAndOverride.mockReturnValue(false);
    const inner = new UnauthorizedError('inner');
    jwt.verify.mockImplementation(() => {
      throw inner;
    });
    expect(() =>
      guard.canActivate(ctx({ headers: { authorization: 'Bearer t' } })),
    ).toThrow(inner);
  });
});
