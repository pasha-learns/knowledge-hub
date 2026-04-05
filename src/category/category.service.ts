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
import {
  applyPagination,
  applySort,
} from '../common/utils/list-helpers';
import { PaginatedResult } from '../common/dto/list-query.dto';
import { ArticleService } from '../article/article.service';

@Injectable()
export class CategoryService {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categories: ICategoryRepository,
    private readonly articleService: ArticleService,
  ) {}

  findAll(
    query: ListQueryDto,
  ): CategoryEntity[] | PaginatedResult<CategoryEntity> {
    let list = this.categories.findAll();
    list = applySort(list, query.sortBy, query.order, [
      'id',
      'name',
      'description',
    ]);
    return applyPagination(list, query.page, query.limit) as
      | CategoryEntity[]
      | PaginatedResult<CategoryEntity>;
  }

  findById(id: string): CategoryEntity {
    const category = this.categories.findById(id);
    if (!category) {
      throw new NotFoundException();
    }
    return category;
  }

  create(dto: CreateCategoryDto, actor?: JwtPayload): CategoryEntity {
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

  update(
    id: string,
    dto: UpdateCategoryDto,
    actor?: JwtPayload,
  ): CategoryEntity {
    const category = this.categories.findById(id);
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

  delete(id: string, actor?: JwtPayload): void {
    const category = this.categories.findById(id);
    if (!category) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    this.articleService.nullifyCategory(id);
    this.categories.delete(id);
  }
}
