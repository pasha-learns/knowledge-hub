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
import { ICommentRepository } from '../storage/comment.repository.interface';
import { ARTICLE_REPOSITORY, COMMENT_REPOSITORY } from '../storage/repository.tokens';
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
    @Inject(COMMENT_REPOSITORY) private readonly comments: ICommentRepository,
  ) {}

  findAll(
    query: ArticleQueryDto,
  ): ArticleEntity[] | PaginatedResult<ArticleEntity> {
    let list = this.articles.findAll();
    if (query.status !== undefined) {
      list = list.filter((a) => a.status === query.status);
    }
    if (query.categoryId !== undefined) {
      list = list.filter((a) => a.categoryId === query.categoryId);
    }
    if (query.tag !== undefined) {
      list = list.filter((a) => a.tags.includes(query.tag));
    }
    list = applySort(list, query.sortBy, query.order, [
      'id',
      'title',
      'status',
      'createdAt',
      'updatedAt',
      'authorId',
      'categoryId',
    ]);
    return applyPagination(list, query.page, query.limit) as
      | ArticleEntity[]
      | PaginatedResult<ArticleEntity>;
  }

  findById(id: string): ArticleEntity {
    const article = this.articles.findById(id);
    if (!article) {
      throw new NotFoundException();
    }
    return article;
  }

  create(dto: CreateArticleDto, actor?: JwtPayload): ArticleEntity {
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

  update(id: string, dto: UpdateArticleDto, actor?: JwtPayload): ArticleEntity {
    const article = this.articles.findById(id);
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

  delete(id: string, actor?: JwtPayload): void {
    const article = this.articles.findById(id);
    if (!article) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    this.comments.deleteByArticleId(id);
    this.articles.delete(id);
  }

  nullifyCategory(categoryId: string): void {
    for (const article of this.articles.findAll()) {
      if (article.categoryId === categoryId) {
        article.categoryId = null;
        article.updatedAt = Date.now();
        this.articles.save(article);
      }
    }
  }
}
