import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ArticleStatus, UserRole } from '../common/enums';
import { ArticleEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { IArticleRepository } from '../storage/article.repository.interface';
import { ARTICLE_REPOSITORY } from '../storage/repository.tokens';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleQueryDto } from './dto/article-query.dto';
import {
  applyPagination,
  applySort,
} from '../common/utils/list-helpers';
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
      throw new NotFoundException();
    }
    return article;
  }

  async create(
    dto: CreateArticleDto,
    actor?: JwtPayload,
  ): Promise<ArticleEntity> {
    if (isAuthMode()) {
      if (!actor) {
        throw new ForbiddenException();
      }
      if (actor.role === UserRole.VIEWER) {
        throw new ForbiddenException();
      }
      if (actor.role === UserRole.EDITOR) {
        const aid = dto.authorId ?? null;
        if (aid !== null && aid !== actor.userId) {
          throw new ForbiddenException();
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
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor) {
        throw new ForbiddenException();
      }
      if (actor.role === UserRole.VIEWER) {
        throw new ForbiddenException();
      }
      if (actor.role === UserRole.EDITOR) {
        if (article.authorId !== actor.userId) {
          throw new ForbiddenException();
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
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    await this.articles.delete(id);
  }
}
