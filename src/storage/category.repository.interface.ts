import { CategoryEntity } from '../common/entities';

export interface ICategoryRepository {
  findAll(): CategoryEntity[];
  findById(id: string): CategoryEntity | undefined;
  create(category: CategoryEntity): CategoryEntity;
  save(category: CategoryEntity): CategoryEntity;
  delete(id: string): boolean;
}
