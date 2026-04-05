import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { CommentEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { IArticleRepository } from '../storage/article.repository.interface';
import { ICommentRepository } from '../storage/comment.repository.interface';
import { ARTICLE_REPOSITORY, COMMENT_REPOSITORY } from '../storage/repository.tokens';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CommentListQueryDto } from './dto/comment-list-query.dto';
import {
  applyPagination,
  applySort,
} from '../common/utils/list-helpers';
import { PaginatedResult } from '../common/dto/list-query.dto';

@Injectable()
export class CommentService {
  constructor(
    @Inject(ARTICLE_REPOSITORY) private readonly articles: IArticleRepository,
    @Inject(COMMENT_REPOSITORY) private readonly comments: ICommentRepository,
  ) {}

  findByArticle(
    query: CommentListQueryDto,
  ): CommentEntity[] | PaginatedResult<CommentEntity> {
    let list = this.comments.findByArticleId(query.articleId);
    list = applySort(list, query.sortBy, query.order, [
      'id',
      'content',
      'articleId',
      'authorId',
      'createdAt',
    ]);
    return applyPagination(list, query.page, query.limit) as
      | CommentEntity[]
      | PaginatedResult<CommentEntity>;
  }

  findById(id: string): CommentEntity {
    const comment = this.comments.findById(id);
    if (!comment) {
      throw new NotFoundException();
    }
    return comment;
  }

  create(dto: CreateCommentDto, actor?: JwtPayload): CommentEntity {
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
    const article = this.articles.findById(dto.articleId);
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

  delete(id: string, actor?: JwtPayload): void {
    const comment = this.comments.findById(id);
    if (!comment) {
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
        if (comment.authorId !== actor.userId) {
          throw new ForbiddenException();
        }
      }
    }
    this.comments.delete(id);
  }
}
