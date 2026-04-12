import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CategoryEntity } from '../common/entities';
import { ICategoryRepository } from './category.repository.interface';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';
import { mapCategory } from './prisma-mappers';
import { prismaOrderBy } from './prisma-list';

@Injectable()
export class CategoryRepositoryPrisma implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    query: ListQueryDto,
  ): Promise<CategoryEntity[] | PaginatedResult<CategoryEntity>> {
    const orderBy = prismaOrderBy(query.sortBy, query.order, [
      'id',
      'name',
      'description',
    ]);
    if (query.page === undefined && query.limit === undefined) {
      const rows = await this.prisma.category.findMany({ orderBy });
      return rows.map(mapCategory);
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [total, rows] = await Promise.all([
      this.prisma.category.count(),
      this.prisma.category.findMany({
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map(mapCategory),
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<CategoryEntity | undefined> {
    const row = await this.prisma.category.findUnique({ where: { id } });
    return row ? mapCategory(row) : undefined;
  }

  async create(category: CategoryEntity): Promise<CategoryEntity> {
    const row = await this.prisma.category.create({
      data: {
        id: category.id,
        name: category.name,
        description: category.description,
      },
    });
    return mapCategory(row);
  }

  async save(category: CategoryEntity): Promise<CategoryEntity> {
    const row = await this.prisma.category.update({
      where: { id: category.id },
      data: {
        name: category.name,
        description: category.description,
      },
    });
    return mapCategory(row);
  }

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.category.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }
}
