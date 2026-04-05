import { Global, Module } from '@nestjs/common';
import { InMemoryStorageService } from './in-memory-storage.service';
import { UserRepositoryMemory } from './user.repository.memory';
import { ArticleRepositoryMemory } from './article.repository.memory';
import { CategoryRepositoryMemory } from './category.repository.memory';
import { CommentRepositoryMemory } from './comment.repository.memory';
import {
  ARTICLE_REPOSITORY,
  CATEGORY_REPOSITORY,
  COMMENT_REPOSITORY,
  USER_REPOSITORY,
} from './repository.tokens';

@Global()
@Module({
  providers: [
    InMemoryStorageService,
    UserRepositoryMemory,
    ArticleRepositoryMemory,
    CategoryRepositoryMemory,
    CommentRepositoryMemory,
    { provide: USER_REPOSITORY, useExisting: UserRepositoryMemory },
    { provide: ARTICLE_REPOSITORY, useExisting: ArticleRepositoryMemory },
    { provide: CATEGORY_REPOSITORY, useExisting: CategoryRepositoryMemory },
    { provide: COMMENT_REPOSITORY, useExisting: CommentRepositoryMemory },
  ],
  exports: [
    InMemoryStorageService,
    USER_REPOSITORY,
    ARTICLE_REPOSITORY,
    CATEGORY_REPOSITORY,
    COMMENT_REPOSITORY,
  ],
})
export class StorageModule {}
