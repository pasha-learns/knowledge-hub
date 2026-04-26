import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ArticleStatus, UserRole } from '../common/enums';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { ValidationError } from '../common/errors/validation.error';
import { ARTICLE_REPOSITORY } from '../storage/repository.tokens';
import { ArticleService } from './article.service';

describe('ArticleService', () => {
  const articles = {
    findById: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  };

  let service: ArticleService;

  beforeEach(async () => {
    vi.clearAllMocks();
    delete process.env.TEST_MODE;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticleService,
        { provide: ARTICLE_REPOSITORY, useValue: articles },
      ],
    }).compile();
    service = module.get(ArticleService);
  });

  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('findAll passes query to repository', async () => {
    const q = { status: ArticleStatus.DRAFT, tag: 't', categoryId: 'c' } as any;
    articles.findMany.mockResolvedValue([]);
    await service.findAll(q);
    expect(articles.findMany).toHaveBeenCalledWith(q);
  });

  it('findById throws for missing article', async () => {
    articles.findById.mockResolvedValue(undefined);
    await expect(service.findById('x')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('findById returns article', async () => {
    const a = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
      authorId: null,
      categoryId: null,
      tags: [],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue(a);
    const out = await service.findById('1');
    expect(out.id).toBe('1');
  });

  it('update applies status transition draft to published', async () => {
    const existing = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
      authorId: 'a',
      categoryId: null,
      tags: [],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue({ ...existing });
    articles.save.mockImplementation(async (a) => a);
    const out = await service.update('1', { status: ArticleStatus.PUBLISHED });
    expect(out.status).toBe(ArticleStatus.PUBLISHED);
  });

  it('update rejects invalid status transition', async () => {
    const existing = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
      authorId: 'a',
      categoryId: null,
      tags: [],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue({ ...existing });
    await expect(
      service.update('1', { status: ArticleStatus.ARCHIVED }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('update sets tags when provided', async () => {
    const existing = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.PUBLISHED,
      authorId: 'a',
      categoryId: null,
      tags: ['a'],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue({ ...existing });
    articles.save.mockImplementation(async (a) => a);
    const out = await service.update('1', { tags: ['b', 'c'] });
    expect(out.tags).toEqual(['b', 'c']);
  });

  describe('auth mode', () => {
    beforeEach(() => {
      process.env.TEST_MODE = 'auth';
    });

    it('create forbids viewer', async () => {
      await expect(
        service.create(
          { title: 't', content: 'c' },
          { userId: 'u', login: 'l', role: UserRole.VIEWER },
        ),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('delete requires admin', async () => {
      await expect(service.delete('1')).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('delete with admin', async () => {
      articles.findById.mockResolvedValue({
        id: '1',
        title: 't',
        content: 'c',
        status: ArticleStatus.DRAFT,
        authorId: null,
        categoryId: null,
        tags: [],
        createdAt: 1,
        updatedAt: 1,
      });
      articles.delete.mockResolvedValue(undefined);
      await service.delete('1', {
        userId: 'a',
        login: 'a',
        role: UserRole.ADMIN,
      });
      expect(articles.delete).toHaveBeenCalledWith('1');
    });
  });

  it('create without auth persists article', async () => {
    articles.create.mockImplementation(async (a) => a);
    const a = await service.create({ title: 't', content: 'c' });
    expect(a.title).toBe('t');
    expect(a.status).toBe(ArticleStatus.DRAFT);
  });

  it('update with editor same author', async () => {
    process.env.TEST_MODE = 'auth';
    const existing = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
      authorId: 'u1',
      categoryId: null,
      tags: [],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue({ ...existing });
    articles.save.mockImplementation(async (x) => x);
    await service.update(
      '1',
      { title: 'n' },
      { userId: 'u1', login: 'e', role: UserRole.EDITOR },
    );
    expect(articles.save).toHaveBeenCalled();
  });

  it('create editor must match authorId when set', async () => {
    process.env.TEST_MODE = 'auth';
    await expect(
      service.create(
        { title: 't', content: 'c', authorId: 'other' },
        { userId: 'e', login: 'e', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update without actor in auth', async () => {
    process.env.TEST_MODE = 'auth';
    await expect(service.update('1', { title: 'n' })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('update viewer forbidden', async () => {
    process.env.TEST_MODE = 'auth';
    await expect(
      service.update('1', { title: 'n' }, {
        userId: 'v',
        login: 'v',
        role: UserRole.VIEWER,
      } as any),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update editor not owner of article', async () => {
    process.env.TEST_MODE = 'auth';
    articles.findById.mockResolvedValue({
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
      authorId: 'other',
      categoryId: null,
      tags: [],
      createdAt: 1,
      updatedAt: 1,
    });
    await expect(
      service.update(
        '1',
        { title: 'n' },
        { userId: 'e', login: 'e', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('update sets author and category and tags', async () => {
    const existing = {
      id: '1',
      title: 't',
      content: 'c',
      status: ArticleStatus.PUBLISHED,
      authorId: 'a1',
      categoryId: 'c0',
      tags: ['x'],
      createdAt: 1,
      updatedAt: 1,
    };
    articles.findById.mockResolvedValue({ ...existing });
    articles.save.mockImplementation(async (a) => a);
    const out = await service.update('1', {
      authorId: 'a2',
      categoryId: 'c1',
      tags: ['y'],
    });
    expect(out.authorId).toBe('a2');
    expect(out.categoryId).toBe('c1');
    expect(out.tags).toEqual(['y']);
  });

  it('delete not found in auth', async () => {
    process.env.TEST_MODE = 'auth';
    articles.findById.mockResolvedValue(undefined);
    await expect(
      service.delete('1', {
        userId: 'a',
        login: 'a',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
