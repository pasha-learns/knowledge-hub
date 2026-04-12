import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { CategoryEntity, JwtPayload } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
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
      throw new NotFoundException();
    }
    return category;
  }

  async create(
    dto: CreateCategoryDto,
    actor?: JwtPayload,
  ): Promise<CategoryEntity> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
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
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    category.name = dto.name;
    category.description = dto.description;
    return this.categories.save(category);
  }

  async delete(id: string, actor?: JwtPayload): Promise<void> {
    const category = await this.categories.findById(id);
    if (!category) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    const ok = await this.categories.delete(id);
    if (!ok) {
      throw new NotFoundException();
    }
  }
}
