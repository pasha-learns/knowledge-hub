import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ArticleStatus, UserRole } from '../common/enums';
import { ArticleEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { assertArticleStatusTransition } from './article-status.util';
import { IArticleRepository } from '../storage/article.repository.interface';
import { ARTICLE_REPOSITORY } from '../storage/repository.tokens';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleQueryDto } from './dto/article-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

@Injectable()
export class ArticleService {
  constructor(
    @Inject(ARTICLE_REPOSITORY) private readonly articles: IArticleRepository,
  ) {}

  async findAll(
    query: ArticleQueryDto,
  ): Promise<ArticleEntity[] | PaginatedResult<ArticleEntity>> {
    return this.articles.findMany(query);
  }

  async findById(id: string): Promise<ArticleEntity> {
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundError();
    }
    return article;
  }

  async create(
    dto: CreateArticleDto,
    actor?: JwtPayload,
  ): Promise<ArticleEntity> {
    if (isAuthMode()) {
      if (!actor) {
        throw new ForbiddenError();
      }
      if (actor.role === UserRole.VIEWER) {
        throw new ForbiddenError();
      }
      if (actor.role === UserRole.EDITOR) {
        const aid = dto.authorId ?? null;
        if (aid !== null && aid !== actor.userId) {
          throw new ForbiddenError();
        }
      }
    }
    const now = Date.now();
    const article: ArticleEntity = {
      id: randomUUID(),
      title: dto.title,
      content: dto.content,
      status: dto.status ?? ArticleStatus.DRAFT,
      authorId: dto.authorId ?? null,
      categoryId: dto.categoryId ?? null,
      tags: dto.tags ?? [],
      createdAt: now,
      updatedAt: now,
    };
    return this.articles.create(article);
  }

  async update(
    id: string,
    dto: UpdateArticleDto,
    actor?: JwtPayload,
  ): Promise<ArticleEntity> {
    if (isAuthMode()) {
      if (!actor) {
        throw new ForbiddenError();
      }
      if (actor.role === UserRole.VIEWER) {
        throw new ForbiddenError();
      }
    }
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundError();
    }
    if (isAuthMode()) {
      if (actor.role === UserRole.EDITOR) {
        if (article.authorId !== actor.userId) {
          throw new ForbiddenError();
        }
      }
    }
    if (dto.title !== undefined) {
      article.title = dto.title;
    }
    if (dto.content !== undefined) {
      article.content = dto.content;
    }
    if (dto.status !== undefined) {
      assertArticleStatusTransition(article.status, dto.status);
      article.status = dto.status;
    }
    if (dto.authorId !== undefined) {
      article.authorId = dto.authorId;
    }
    if (dto.categoryId !== undefined) {
      article.categoryId = dto.categoryId;
    }
    if (dto.tags !== undefined) {
      article.tags = dto.tags;
    }
    article.updatedAt = Date.now();
    return this.articles.save(article);
  }

  async delete(id: string, actor?: JwtPayload): Promise<void> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundError();
    }
    await this.articles.delete(id);
  }
}
