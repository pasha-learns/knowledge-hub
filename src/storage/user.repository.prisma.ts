import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserEntity } from '../common/entities';
import { IUserRepository } from './user.repository.interface';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';
import { mapUser } from './prisma-mappers';
import { prismaOrderBy } from './prisma-list';
import { UserRole as PrismaUserRole } from '@prisma/client';

@Injectable()
export class UserRepositoryPrisma implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    query: ListQueryDto,
  ): Promise<UserEntity[] | PaginatedResult<UserEntity>> {
    const orderBy = prismaOrderBy(query.sortBy, query.order, [
      'id',
      'login',
      'role',
      'createdAt',
      'updatedAt',
    ]);
    if (query.page === undefined && query.limit === undefined) {
      const rows = await this.prisma.user.findMany({ orderBy });
      return rows.map(mapUser);
    }
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [total, rows] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.findMany({
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return {
      data: rows.map(mapUser),
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? mapUser(row) : undefined;
  }

  async findByLogin(login: string): Promise<UserEntity | undefined> {
    const row = await this.prisma.user.findUnique({ where: { login } });
    return row ? mapUser(row) : undefined;
  }

  async create(user: UserEntity): Promise<UserEntity> {
    const row = await this.prisma.user.create({
      data: {
        id: user.id,
        login: user.login,
        password: user.password,
        role: user.role as PrismaUserRole,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      },
    });
    return mapUser(row);
  }

  async save(user: UserEntity): Promise<UserEntity> {
    const row = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        login: user.login,
        password: user.password,
        role: user.role as PrismaUserRole,
        updatedAt: new Date(user.updatedAt),
      },
    });
    return mapUser(row);
  }

  async delete(id: string): Promise<boolean> {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return false;
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.article.updateMany({
        where: { authorId: id },
        data: { authorId: null },
      });
      await tx.comment.deleteMany({ where: { authorId: id } });
      await tx.user.delete({ where: { id } });
    });
    return true;
  }

  async count(): Promise<number> {
    return this.prisma.user.count();
  }
}
