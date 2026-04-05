import { Injectable } from '@nestjs/common';
import { ArticleEntity } from '../common/entities';
import { InMemoryStorageService } from './in-memory-storage.service';
import { IArticleRepository } from './article.repository.interface';

@Injectable()
export class ArticleRepositoryMemory implements IArticleRepository {
  constructor(private readonly store: InMemoryStorageService) {}

  findAll(): ArticleEntity[] {
    return [...this.store.articles.values()];
  }

  findById(id: string): ArticleEntity | undefined {
    return this.store.articles.get(id);
  }

  create(article: ArticleEntity): ArticleEntity {
    this.store.articles.set(article.id, article);
    return article;
  }

  save(article: ArticleEntity): ArticleEntity {
    this.store.articles.set(article.id, article);
    return article;
  }

  delete(id: string): boolean {
    return this.store.articles.delete(id);
  }
}
