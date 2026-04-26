import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { CategoryEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { ICategoryRepository } from '../storage/category.repository.interface';
import { CATEGORY_REPOSITORY } from '../storage/repository.tokens';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

@Injectable()
export class CategoryService {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: ICategoryRepository,
  ) {}

  async findAll(
    query: ListQueryDto,
  ): Promise<CategoryEntity[] | PaginatedResult<CategoryEntity>> {
    return this.categories.findMany(query);
  }

  async findById(id: string): Promise<CategoryEntity> {
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundError();
    }
    return category;
  }

  async create(
    dto: CreateCategoryDto,
    actor?: JwtPayload,
  ): Promise<CategoryEntity> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const category: CategoryEntity = {
      id: randomUUID(),
      name: dto.name,
      description: dto.description,
    };
    return this.categories.create(category);
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
    actor?: JwtPayload,
  ): Promise<CategoryEntity> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundError();
    }
    category.name = dto.name;
    category.description = dto.description;
    return this.categories.save(category);
  }

  async delete(id: string, actor?: JwtPayload): Promise<void> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundError();
    }
    const ok = await this.categories.delete(id);
    if (!ok) {
      throw new NotFoundError();
    }
  }
}
