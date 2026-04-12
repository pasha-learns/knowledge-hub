import { Injectable } from '@nestjs/common';
import { ArticleStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ArticleEntity } from '../common/entities';
import { IArticleRepository } from './article.repository.interface';
import { ArticleQueryDto } from '../article/dto/article-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';
import { mapArticle } from './prisma-mappers';
import { prismaOrderBy } from './prisma-list';

const tagInclude = { tags: { select: { name: true } } } as const;

@Injectable()
export class ArticleRepositoryPrisma implements IArticleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<ArticleEntity | undefined> {
    const row = await this.prisma.article.findUnique({
      where: { id },
      include: tagInclude,
    });
    return row ? mapArticle(row) : undefined;
  }

  async findMany(
    query: ArticleQueryDto,
  ): Promise<ArticleEntity[] | PaginatedResult<ArticleEntity>> {
    const where: Prisma.ArticleWhereInput = {};
    if (query.status !== undefined) {
      where.status = query.status as ArticleStatus;
    }
    if (query.categoryId !== undefined) {
      where.categoryId = query.categoryId;
    }
    if (query.tag !== undefined) {
      where.tags = { some: { name: query.tag } };
    }
    const orderBy = prismaOrderBy(query.sortBy, query.order, [
      'id',
      'title',
      'status',
      'createdAt',
      'updatedAt',
      'authorId',
      'categoryId',
    ]);
    if (query.page === undefined && query.limit === undefined) {
      const rows = await this.prisma.article.findMany({
        where,
        orderBy,
        include: tagInclude,
      });
      return rows.map(mapArticle);
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [total, rows] = await Promise.all([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        orderBy,
        include: tagInclude,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map(mapArticle),
      total,
      page,
      limit,
    };
  }

  async create(article: ArticleEntity): Promise<ArticleEntity> {
    const row = await this.prisma.article.create({
      data: {
        id: article.id,
        title: article.title,
        content: article.content,
        status: article.status as ArticleStatus,
        createdAt: new Date(article.createdAt),
        updatedAt: new Date(article.updatedAt),
        author: article.authorId
          ? { connect: { id: article.authorId } }
          : undefined,
        category: article.categoryId
          ? { connect: { id: article.categoryId } }
          : undefined,
        tags: {
          connectOrCreate: article.tags.map((name) => ({
            where: { name },
            create: { name },
          })),
        },
      },
      include: tagInclude,
    });
    return mapArticle(row);
  }

  async save(article: ArticleEntity): Promise<ArticleEntity> {
    const row = await this.prisma.article.update({
      where: { id: article.id },
      data: {
        title: article.title,
        content: article.content,
        status: article.status as ArticleStatus,
        updatedAt: new Date(article.updatedAt),
        author:
          article.authorId === null
            ? { disconnect: true }
            : { connect: { id: article.authorId } },
        category:
          article.categoryId === null
            ? { disconnect: true }
            : { connect: { id: article.categoryId } },
        tags: {
          set: [],
          connectOrCreate: article.tags.map((name) => ({
            where: { name },
            create: { name },
          })),
        },
      },
      include: tagInclude,
    });
    return mapArticle(row);
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.article.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }
}
