import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../enums';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { ForbiddenError } from '../errors/forbidden.error';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  it('returns true when no @Roles metadata', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    };
    const m = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const g = m.get(RolesGuard);
    const ctx: ExecutionContext = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({}) }),
    } as any;
    expect(g.canActivate(ctx)).toBe(true);
  });

  it('returns true when role matches', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([UserRole.ADMIN]),
    };
    const m = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const g = m.get(RolesGuard);
    const ctx: ExecutionContext = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: '1', role: UserRole.ADMIN, login: 'a' },
        }),
      }),
    } as any;
    expect(g.canActivate(ctx)).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
      expect.anything(),
      expect.anything(),
    ]);
  });

  it('throws when role missing on request', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([UserRole.ADMIN]),
    };
    const m = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const g = m.get(RolesGuard);
    const ctx: ExecutionContext = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => ({}) }),
    } as any;
    expect(() => g.canActivate(ctx)).toThrow(ForbiddenError);
  });

  it('throws when role insufficient', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([UserRole.ADMIN]),
    };
    const m = await Test.createTestingModule({
      providers: [RolesGuard, { provide: Reflector, useValue: reflector }],
    }).compile();
    const g = m.get(RolesGuard);
    const ctx: ExecutionContext = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: '1', role: UserRole.VIEWER, login: 'v' },
        }),
      }),
    } as any;
    expect(() => g.canActivate(ctx)).toThrow(ForbiddenError);
  });
});
