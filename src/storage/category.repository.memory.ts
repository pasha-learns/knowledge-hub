import { Injectable } from '@nestjs/common';
import { CategoryEntity } from '../common/entities';
import { InMemoryStorageService } from './in-memory-storage.service';
import { ICategoryRepository } from './category.repository.interface';

@Injectable()
export class CategoryRepositoryMemory implements ICategoryRepository {
  constructor(private readonly store: InMemoryStorageService) {}

  findAll(): CategoryEntity[] {
    return [...this.store.categories.values()];
  }

  findById(id: string): CategoryEntity | undefined {
    return this.store.categories.get(id);
  }

  create(category: CategoryEntity): CategoryEntity {
    this.store.categories.set(category.id, category);
    return category;
  }

  save(category: CategoryEntity): CategoryEntity {
    this.store.categories.set(category.id, category);
    return category;
  }

  delete(id: string): boolean {
    return this.store.categories.delete(id);
  }
}
