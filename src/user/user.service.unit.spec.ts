import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../common/enums';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { ValidationError } from '../common/errors/validation.error';
import { USER_REPOSITORY } from '../storage/repository.tokens';
import { UserService } from './user.service';

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('hashed'),
    compare: vi.fn().mockResolvedValue(true),
  },
  hash: vi.fn().mockResolvedValue('hashed'),
  compare: vi.fn().mockResolvedValue(true),
}));

import * as bcrypt from 'bcrypt';

describe('UserService', () => {
  const store = {
    findByLogin: vi.fn(),
    findById: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  };

  const config = {
    get: vi.fn((key: string, def?: unknown) => {
      if (key === 'CRYPT_SALT') {
        return '4';
      }
      return def;
    }),
  };

  let service: UserService;

  beforeEach(async () => {
    vi.clearAllMocks();
    delete process.env.TEST_MODE;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: USER_REPOSITORY, useValue: store },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = module.get(UserService);
  });

  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('toPublicUser strips password from shape', () => {
    const pub = service.toPublicUser({
      id: '1',
      login: 'a',
      password: 'secret',
      role: UserRole.VIEWER,
      createdAt: 1,
      updatedAt: 2,
    });
    expect(pub).not.toHaveProperty('password');
    expect(pub.login).toBe('a');
  });

  it('createRaw throws when login is duplicate', async () => {
    store.findByLogin.mockResolvedValue({ id: 'x' });
    await expect(
      service.createRaw({
        id: 'n',
        login: 'dup',
        password: 'p',
        role: UserRole.VIEWER,
        createdAt: 0,
        updatedAt: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('createRaw creates when login is free', async () => {
    store.findByLogin.mockResolvedValue(undefined);
    const entity = {
      id: 'n',
      login: 'new',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    };
    store.create.mockResolvedValue(entity);
    const out = await service.createRaw(entity);
    expect(store.create).toHaveBeenCalledWith(entity);
    expect(out).toBe(entity);
  });

  it('findById throws NotFoundError when missing', async () => {
    store.findById.mockResolvedValue(undefined);
    await expect(service.findById('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('create hashes password and assigns default role VIEWER', async () => {
    store.findByLogin.mockResolvedValue(undefined);
    store.create.mockImplementation(async (u: { id: string }) => u);
    const dto = { login: 'u', password: 'p' };
    const out = await service.create(dto);
    expect(bcrypt.hash).toHaveBeenCalledWith('p', 4);
    expect(out.role).toBe(UserRole.VIEWER);
    expect(out).not.toHaveProperty('password');
  });

  it('create throws ConflictException on duplicate login', async () => {
    store.findByLogin.mockResolvedValue({ id: 'x' });
    await expect(
      service.create({ login: 'u', password: 'p' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  describe('edge cases and auth mode', () => {
    beforeEach(() => {
      process.env.TEST_MODE = 'auth';
    });

    it('create requires admin actor in auth mode', async () => {
      store.findByLogin.mockResolvedValue(undefined);
      store.create.mockImplementation(async (u: { id: string }) => u);
      await expect(
        service.create({ login: 'u', password: 'p' }),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('create allows admin actor', async () => {
      store.findByLogin.mockResolvedValue(undefined);
      store.create.mockImplementation(async (u: { id: string }) => u);
      const out = await service.create(
        { login: 'u', password: 'p' },
        {
          userId: 'a',
          login: 'admin',
          role: UserRole.ADMIN,
        },
      );
      expect(out.login).toBe('u');
    });

    it('delete requires admin in auth mode', async () => {
      store.findById.mockResolvedValue({
        id: '1',
        login: 'x',
        password: 'p',
        role: UserRole.VIEWER,
        createdAt: 0,
        updatedAt: 0,
      });
      await expect(service.delete('1')).rejects.toBeInstanceOf(ForbiddenError);
    });
  });

  it('countUsers delegates', async () => {
    store.count.mockResolvedValue(3);
    expect(await service.countUsers()).toBe(3);
  });

  it('findAll maps to public', async () => {
    store.findMany.mockResolvedValue([
      {
        id: '1',
        login: 'a',
        password: 'p',
        role: UserRole.VIEWER,
        createdAt: 0,
        updatedAt: 0,
      },
    ]);
    const r = await service.findAll({} as any);
    expect(Array.isArray(r) && r[0]!.login).toBe('a');
  });

  it('findAll paginated maps data', async () => {
    store.findMany.mockResolvedValue({
      data: [
        {
          id: '1',
          login: 'a',
          password: 'p',
          role: UserRole.VIEWER,
          createdAt: 0,
          updatedAt: 0,
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
    } as any);
    const r = await service.findAll({ page: 1 } as any);
    if (!Array.isArray(r) && r.data) {
      expect(r.data[0]!.login).toBe('a');
    } else {
      expect(false).toBe(true);
    }
  });

  it('findById returns public user', async () => {
    store.findById.mockResolvedValue({
      id: '1',
      login: 'a',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    const u = await service.findById('1');
    expect(u.login).toBe('a');
  });

  it('update password flow', async () => {
    process.env.TEST_MODE = 'auth';
    store.findById.mockResolvedValue({
      id: 'u1',
      login: 'a',
      password: 'oldhash',
      role: UserRole.EDITOR,
      createdAt: 0,
      updatedAt: 0,
    });
    store.save.mockImplementation(async (x) => x);
    const out = await service.update(
      'u1',
      { oldPassword: 'a', newPassword: 'b' } as any,
      { userId: 'u1', login: 'a', role: UserRole.EDITOR },
    );
    expect(out).not.toHaveProperty('password');
  });

  it('admin can update another user password', async () => {
    process.env.TEST_MODE = 'auth';
    store.findById.mockResolvedValue({
      id: 'u2',
      login: 'b',
      password: 'oldhash',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    store.save.mockImplementation(async (x) => x);
    await service.update(
      'u2',
      { oldPassword: 'a', newPassword: 'b' } as any,
      { userId: 'a1', login: 'a', role: UserRole.ADMIN },
    );
    expect(store.save).toHaveBeenCalled();
  });

  it('editor cannot change another users password', async () => {
    process.env.TEST_MODE = 'auth';
    store.findById.mockResolvedValue({
      id: 'u2',
      login: 'b',
      password: 'oldhash',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    await expect(
      service.update(
        'u2',
        { oldPassword: 'a', newPassword: 'b' } as any,
        { userId: 'e1', login: 'e', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update password fails when old password wrong', async () => {
    process.env.TEST_MODE = 'auth';
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);
    store.findById.mockResolvedValue({
      id: 'u1',
      login: 'a',
      password: 'h',
      role: UserRole.EDITOR,
      createdAt: 0,
      updatedAt: 0,
    });
    await expect(
      service.update(
        'u1',
        { oldPassword: 'x', newPassword: 'b' } as any,
        { userId: 'u1', login: 'a', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update throws when user missing', async () => {
    store.findById.mockResolvedValue(undefined);
    await expect(
      service.update(
        '1',
        { oldPassword: 'a', newPassword: 'b' } as any,
        { userId: '1', login: 'a', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deletes when not in auth mode', async () => {
    store.findById.mockResolvedValue({
      id: '1',
      login: 'x',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    store.delete.mockResolvedValue(true);
    await service.delete('1');
    expect(store.delete).toHaveBeenCalledWith('1');
  });

  it('delete in auth with admin', async () => {
    process.env.TEST_MODE = 'auth';
    store.findById.mockResolvedValue({
      id: '1',
      login: 'x',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    store.delete.mockResolvedValue(true);
    await service.delete('1', {
      userId: 'a',
      login: 'a',
      role: UserRole.ADMIN,
    });
    expect(store.delete).toHaveBeenCalled();
  });

  it('update changes role for admin in auth', async () => {
    process.env.TEST_MODE = 'auth';
    const u = {
      id: '1',
      login: 'a',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    };
    store.findById.mockResolvedValue({ ...u });
    store.save.mockImplementation(async (x) => x);
    const out = await service.update('1', { role: UserRole.EDITOR } as any, {
      userId: 'a',
      login: 'a',
      role: UserRole.ADMIN,
    });
    expect(out.role).toBe(UserRole.EDITOR);
  });

  it('update role only requires admin actor', async () => {
    process.env.TEST_MODE = 'auth';
    store.findById.mockResolvedValue({
      id: '1',
      login: 'a',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    await expect(
      service.update('1', { role: UserRole.EDITOR } as any, {
        userId: '1',
        login: 'a',
        role: UserRole.EDITOR,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update rejects invalid dto combination', async () => {
    await expect(
      service.update('1', { role: UserRole.EDITOR, oldPassword: 'a' } as any),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('update rejects password pair with role', async () => {
    await expect(
      service.update('1', {
        role: UserRole.EDITOR,
        oldPassword: 'a',
        newPassword: 'b',
      } as any),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('role update without auth mode throws', async () => {
    await expect(
      service.update('1', { role: UserRole.ADMIN } as any),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('findByIdInternal and findByLoginInternal delegate', async () => {
    store.findById.mockResolvedValue(undefined);
    store.findByLogin.mockResolvedValue(undefined);
    expect(await service.findByIdInternal('x')).toBeUndefined();
    expect(await service.findByLoginInternal('l')).toBeUndefined();
  });

  it('delete when second delete returns false', async () => {
    store.findById.mockResolvedValue({
      id: '1',
      login: 'x',
      password: 'p',
      role: UserRole.VIEWER,
      createdAt: 0,
      updatedAt: 0,
    });
    store.delete.mockResolvedValue(false);
    await expect(service.delete('1')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete when user missing', async () => {
    store.findById.mockResolvedValue(undefined);
    await expect(service.delete('1')).rejects.toBeInstanceOf(NotFoundError);
  });
});
