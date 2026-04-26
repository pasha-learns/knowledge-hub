import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../common/enums';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { CATEGORY_REPOSITORY } from '../storage/repository.tokens';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  const categories = {
    findById: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  };
  let service: CategoryService;

  beforeEach(async () => {
    vi.clearAllMocks();
    delete process.env.TEST_MODE;
    const m = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: CATEGORY_REPOSITORY, useValue: categories },
      ],
    }).compile();
    service = m.get(CategoryService);
  });

  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('findById not found', async () => {
    categories.findById.mockResolvedValue(undefined);
    await expect(service.findById('i')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('create in auth without admin is forbidden', async () => {
    process.env.TEST_MODE = 'auth';
    await expect(
      service.create({ name: 'n', description: 'd' }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('create in auth with admin', async () => {
    process.env.TEST_MODE = 'auth';
    categories.create.mockImplementation(async (c) => c);
    const c = await service.create(
      { name: 'n', description: 'd' },
      { userId: '1', login: 'a', role: UserRole.ADMIN },
    );
    expect(c.name).toBe('n');
  });

  it('findAll delegates', async () => {
    categories.findMany.mockResolvedValue([]);
    await service.findAll({} as any);
    expect(categories.findMany).toHaveBeenCalled();
  });

  it('findById returns entity', async () => {
    categories.findById.mockResolvedValue({
      id: '1',
      name: 'n',
      description: 'd',
    });
    const c = await service.findById('1');
    expect(c.id).toBe('1');
  });

  it('update and delete', async () => {
    process.env.TEST_MODE = 'auth';
    categories.findById.mockResolvedValue({
      id: '1',
      name: 'n',
      description: 'd',
    });
    categories.save.mockImplementation(async (x) => x);
    const u = await service.update(
      '1',
      { name: 'u', description: 'd2' },
      { userId: 'a', login: 'a', role: UserRole.ADMIN },
    );
    expect(u.name).toBe('u');
    categories.findById.mockResolvedValue({
      id: '1',
      name: 'u',
      description: 'd2',
    });
    categories.delete.mockResolvedValue(true);
    await service.delete('1', {
      userId: 'a',
      login: 'a',
      role: UserRole.ADMIN,
    });
    expect(categories.delete).toHaveBeenCalled();
  });

  it('update when category missing', async () => {
    process.env.TEST_MODE = 'auth';
    categories.findById.mockResolvedValue(undefined);
    await expect(
      service.update(
        '1',
        { name: 'u', description: 'd' },
        { userId: 'a', login: 'a', role: UserRole.ADMIN },
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete when category missing', async () => {
    process.env.TEST_MODE = 'auth';
    categories.findById.mockResolvedValue(undefined);
    await expect(
      service.delete('1', {
        userId: 'a',
        login: 'a',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete when store returns false', async () => {
    process.env.TEST_MODE = 'auth';
    categories.findById.mockResolvedValue({
      id: '1',
      name: 'n',
      description: 'd',
    });
    categories.delete.mockResolvedValue(false);
    await expect(
      service.delete('1', {
        userId: 'a',
        login: 'a',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
