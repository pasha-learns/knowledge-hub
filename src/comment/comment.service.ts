import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { CommentEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { IArticleRepository } from '../storage/article.repository.interface';
import { ICommentRepository } from '../storage/comment.repository.interface';
import {
  ARTICLE_REPOSITORY,
  COMMENT_REPOSITORY,
} from '../storage/repository.tokens';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CommentListQueryDto } from './dto/comment-list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

@Injectable()
export class CommentService {
  constructor(
    @Inject(ARTICLE_REPOSITORY) private readonly articles: IArticleRepository,
    @Inject(COMMENT_REPOSITORY) private readonly comments: ICommentRepository,
  ) {}

  async findByArticle(
    query: CommentListQueryDto,
  ): Promise<CommentEntity[] | PaginatedResult<CommentEntity>> {
    return this.comments.findManyByArticle(query);
  }

  async findById(id: string): Promise<CommentEntity> {
    const comment = await this.comments.findById(id);
    if (!comment) {
      throw new NotFoundError();
    }
    return comment;
  }

  async create(
    dto: CreateCommentDto,
    actor?: JwtPayload,
  ): Promise<CommentEntity> {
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
    const article = await this.articles.findById(dto.articleId);
    if (!article) {
      throw new UnprocessableEntityException();
    }
    const comment: CommentEntity = {
      id: randomUUID(),
      content: dto.content,
      articleId: dto.articleId,
      authorId: dto.authorId ?? null,
      createdAt: Date.now(),
    };
    return this.comments.create(comment);
  }

  async delete(id: string, actor?: JwtPayload): Promise<void> {
    if (isAuthMode()) {
      if (!actor) {
        throw new ForbiddenError();
      }
      if (actor.role === UserRole.VIEWER) {
        throw new ForbiddenError();
      }
    }
    const comment = await this.comments.findById(id);
    if (!comment) {
      throw new NotFoundError();
    }
    if (isAuthMode()) {
      if (actor.role === UserRole.EDITOR) {
        if (comment.authorId !== actor.userId) {
          throw new ForbiddenError();
        }
      }
    }
    const ok = await this.comments.delete(id);
    if (!ok) {
      throw new NotFoundError();
    }
  }
}
