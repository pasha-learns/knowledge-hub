import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CommentEntity } from '../common/entities';
import { ICommentRepository } from './comment.repository.interface';
import { CommentListQueryDto } from '../comment/dto/comment-list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';
import { mapComment } from './prisma-mappers';
import { prismaOrderBy } from './prisma-list';

@Injectable()
export class CommentRepositoryPrisma implements ICommentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findManyByArticle(
    query: CommentListQueryDto,
  ): Promise<CommentEntity[] | PaginatedResult<CommentEntity>> {
    const where = { articleId: query.articleId };
    const orderBy = prismaOrderBy(query.sortBy, query.order, [
      'id',
      'content',
      'articleId',
      'authorId',
      'createdAt',
    ]);
    if (query.page === undefined && query.limit === undefined) {
      const rows = await this.prisma.comment.findMany({ where, orderBy });
      return rows.map(mapComment);
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [total, rows] = await Promise.all([
      this.prisma.comment.count({ where }),
      this.prisma.comment.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map(mapComment),
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<CommentEntity | undefined> {
    const row = await this.prisma.comment.findUnique({ where: { id } });
    return row ? mapComment(row) : undefined;
  }

  async create(comment: CommentEntity): Promise<CommentEntity> {
    const row = await this.prisma.comment.create({
      data: {
        id: comment.id,
        content: comment.content,
        createdAt: new Date(comment.createdAt),
        article: { connect: { id: comment.articleId } },
        author: comment.authorId
          ? { connect: { id: comment.authorId } }
          : undefined,
      },
    });
    return mapComment(row);
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.comment.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }
}
