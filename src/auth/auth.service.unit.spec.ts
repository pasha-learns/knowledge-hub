import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../common/enums';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { UnauthorizedError } from '../common/errors/unauthorized.error';
import { PrismaService } from '../prisma/prisma.service';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('hash'),
    compare: vi.fn().mockResolvedValue(true),
  },
  hash: vi.fn().mockResolvedValue('hash'),
  compare: vi.fn().mockResolvedValue(true),
}));

import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  const userService = {
    countUsers: vi.fn(),
    createRaw: vi.fn(),
    findByLoginInternal: vi.fn(),
    findByIdInternal: vi.fn(),
    toPublicUser: vi.fn((u: { id: string }) => ({
      id: u.id,
      login: u.login,
      role: u.role,
      createdAt: 0,
      updatedAt: 0,
    })),
  };

  const jwt = {
    sign: vi.fn().mockReturnValue('jwt.token'),
    verify: vi.fn(),
  };

  const cfg = {
    get: vi.fn((k: string, d?: string) => {
      const m: Record<string, string> = {
        CRYPT_SALT: '4',
        JWT_SECRET_KEY: 'access',
        JWT_SECRET_REFRESH_KEY: 'refresh',
        TOKEN_EXPIRE_TIME: '15m',
        TOKEN_REFRESH_EXPIRE_TIME: '7d',
      };
      return m[k] ?? d;
    }),
  };

  const prisma = {
    revokedRefreshToken: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  };

  let service: AuthService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: cfg },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('signup makes first user admin', async () => {
    userService.countUsers.mockResolvedValue(0);
    userService.createRaw.mockImplementation(async (e) => e);
    const out = await service.signup({ login: 'a', password: 'p' });
    expect(userService.createRaw).toHaveBeenCalled();
    const call = userService.createRaw.mock.calls[0][0];
    expect(call.role).toBe(UserRole.ADMIN);
    expect(out.id).toBeDefined();
  });

  it('signup makes subsequent user viewer', async () => {
    userService.countUsers.mockResolvedValue(1);
    userService.createRaw.mockImplementation(async (e) => e);
    await service.signup({ login: 'b', password: 'p' });
    const call = userService.createRaw.mock.calls[0][0];
    expect(call.role).toBe(UserRole.VIEWER);
  });

  it('login throws when user missing', async () => {
    userService.findByLoginInternal.mockResolvedValue(undefined);
    await expect(service.login({ login: 'x', password: 'p' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('login issues tokens when password matches', async () => {
    userService.findByLoginInternal.mockResolvedValue({
      id: '1',
      login: 'u',
      password: 'stored',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    const out = await service.login({ login: 'u', password: 'p' });
    expect(jwt.sign).toHaveBeenCalled();
    expect(out).toEqual({ accessToken: 'jwt.token', refreshToken: 'jwt.token' });
  });

  it('login fails when password mismatch', async () => {
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);
    userService.findByLoginInternal.mockResolvedValue({
      id: '1',
      login: 'u',
      password: 'stored',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    await expect(service.login({ login: 'u', password: 'wrong' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('refresh throws UnauthorizedError when body empty', async () => {
    await expect(service.refresh(undefined)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('refresh throws when token revoked in db', async () => {
    jwt.verify.mockReturnValue({ userId: '1', jti: 'j' });
    prisma.revokedRefreshToken.findUnique.mockResolvedValue({ jti: 'j' });
    userService.findByIdInternal.mockResolvedValue({
      id: '1',
      login: 'l',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    await expect(
      service.refresh('refresh.tok'),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('refresh reissues when valid', async () => {
    jwt.verify.mockReturnValue({ userId: '1' });
    userService.findByIdInternal.mockResolvedValue({
      id: '1',
      login: 'l',
      password: 'p',
      role: UserRole.EDITOR,
      createdAt: 0,
      updatedAt: 0,
    });
    const out = await service.refresh('refresh.tok');
    expect(out.accessToken).toBe('jwt.token');
  });

  it('refresh throws ForbiddenError when verify fails', async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error('expired');
    });
    await expect(
      service.refresh('bad'),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('logout upserts revoked record when jti present', async () => {
    jwt.verify.mockReturnValue({ jti: 'j', exp: Math.floor(Date.now() / 1000) + 60 });
    prisma.revokedRefreshToken.upsert.mockResolvedValue({} as any);
    await service.logout('tok');
    expect(prisma.revokedRefreshToken.upsert).toHaveBeenCalled();
  });

  it('refresh with jti not revoked succeeds', async () => {
    jwt.verify.mockReturnValue({ userId: '1', jti: 'j' });
    prisma.revokedRefreshToken.findUnique.mockResolvedValue(null);
    userService.findByIdInternal.mockResolvedValue({
      id: '1',
      login: 'l',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    const out = await service.refresh('tok');
    expect(out.accessToken).toBeDefined();
  });

  it('refresh when user deleted returns forbidden', async () => {
    jwt.verify.mockReturnValue({ userId: 'gone' });
    userService.findByIdInternal.mockResolvedValue(undefined);
    await expect(service.refresh('tok')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('logout throws when verify fails', async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error('bad');
    });
    await expect(service.logout('tok')).rejects.toBeInstanceOf(ForbiddenError);
  });
});
