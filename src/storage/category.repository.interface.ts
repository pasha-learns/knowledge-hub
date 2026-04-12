import { CategoryEntity } from '../common/entities';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

export interface ICategoryRepository {
  findMany(
    query: ListQueryDto,
  ): Promise<CategoryEntity[] | PaginatedResult<CategoryEntity>>;
  findById(id: string): Promise<CategoryEntity | undefined>;
  create(category: CategoryEntity): Promise<CategoryEntity>;
  save(category: CategoryEntity): Promise<CategoryEntity>;
  delete(id: string): Promise<boolean>;
}
