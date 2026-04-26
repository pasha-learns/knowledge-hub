import { UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole } from '../common/enums';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import {
  ARTICLE_REPOSITORY,
  COMMENT_REPOSITORY,
} from '../storage/repository.tokens';
import { CommentService } from './comment.service';

describe('CommentService', () => {
  const articles = { findById: vi.fn() };
  const comments = {
    findById: vi.fn(),
    findManyByArticle: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  };
  let service: CommentService;

  beforeEach(async () => {
    vi.clearAllMocks();
    delete process.env.TEST_MODE;
    const m = await Test.createTestingModule({
      providers: [
        CommentService,
        { provide: ARTICLE_REPOSITORY, useValue: articles },
        { provide: COMMENT_REPOSITORY, useValue: comments },
      ],
    }).compile();
    service = m.get(CommentService);
  });

  afterEach(() => {
    delete process.env.TEST_MODE;
  });

  it('create throws when article missing', async () => {
    articles.findById.mockResolvedValue(undefined);
    await expect(
      service.create({ content: 'c', articleId: 'a' }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('findById throws NotFoundError', async () => {
    comments.findById.mockResolvedValue(undefined);
    await expect(service.findById('i')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('create forbids viewer in auth mode', async () => {
    process.env.TEST_MODE = 'auth';
    articles.findById.mockResolvedValue({ id: 'a' } as any);
    await expect(
      service.create(
        { content: 'c', articleId: 'a' },
        { userId: '1', login: 'v', role: UserRole.VIEWER },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('findByArticle delegates', async () => {
    comments.findManyByArticle.mockResolvedValue([]);
    await service.findByArticle({} as any);
    expect(comments.findManyByArticle).toHaveBeenCalled();
  });

  it('create succeeds when article exists', async () => {
    articles.findById.mockResolvedValue({ id: 'a' } as any);
    comments.create.mockImplementation(async (c) => c);
    const c = await service.create({ content: 'c', articleId: 'a' });
    expect(c.content).toBe('c');
  });

  it('delete with editor own comment', async () => {
    process.env.TEST_MODE = 'auth';
    comments.findById.mockResolvedValue({
      id: '1',
      content: 'c',
      articleId: 'a',
      authorId: 'u1',
      createdAt: 1,
    });
    comments.delete.mockResolvedValue(true);
    await service.delete('1', {
      userId: 'u1',
      login: 'e',
      role: UserRole.EDITOR,
    });
    expect(comments.delete).toHaveBeenCalledWith('1');
  });

  it('create with editor wrong authorId', async () => {
    process.env.TEST_MODE = 'auth';
    articles.findById.mockResolvedValue({ id: 'a' } as any);
    await expect(
      service.create(
        { content: 'c', articleId: 'a', authorId: 'other' },
        { userId: 'e', login: 'e', role: UserRole.EDITOR },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('delete without actor in auth', async () => {
    process.env.TEST_MODE = 'auth';
    await expect(service.delete('1')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('delete when comment missing', async () => {
    process.env.TEST_MODE = 'auth';
    comments.findById.mockResolvedValue(undefined);
    await expect(
      service.delete('1', {
        userId: 'u1',
        login: 'e',
        role: UserRole.EDITOR,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete when false', async () => {
    process.env.TEST_MODE = 'auth';
    comments.findById.mockResolvedValue({
      id: '1',
      content: 'c',
      articleId: 'a',
      authorId: 'u1',
      createdAt: 1,
    });
    comments.delete.mockResolvedValue(false);
    await expect(
      service.delete('1', {
        userId: 'u1',
        login: 'e',
        role: UserRole.EDITOR,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('delete editor not author', async () => {
    process.env.TEST_MODE = 'auth';
    comments.findById.mockResolvedValue({
      id: '1',
      content: 'c',
      articleId: 'a',
      authorId: 'u1',
      createdAt: 1,
    });
    await expect(
      service.delete('1', {
        userId: 'u2',
        login: 'e',
        role: UserRole.EDITOR,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
