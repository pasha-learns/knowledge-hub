import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UserRepositoryPrisma } from './user.repository.prisma';
import { ArticleRepositoryPrisma } from './article.repository.prisma';
import { CategoryRepositoryPrisma } from './category.repository.prisma';
import { CommentRepositoryPrisma } from './comment.repository.prisma';
import {
  ARTICLE_REPOSITORY,
  CATEGORY_REPOSITORY,
  COMMENT_REPOSITORY,
  USER_REPOSITORY,
} from './repository.tokens';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    UserRepositoryPrisma,
    ArticleRepositoryPrisma,
    CategoryRepositoryPrisma,
    CommentRepositoryPrisma,
    { provide: USER_REPOSITORY, useExisting: UserRepositoryPrisma },
    { provide: ARTICLE_REPOSITORY, useExisting: ArticleRepositoryPrisma },
    { provide: CATEGORY_REPOSITORY, useExisting: CategoryRepositoryPrisma },
    { provide: COMMENT_REPOSITORY, useExisting: CommentRepositoryPrisma },
  ],
  exports: [
    PrismaModule,
    USER_REPOSITORY,
    ARTICLE_REPOSITORY,
    CATEGORY_REPOSITORY,
    COMMENT_REPOSITORY,
  ],
})
export class StorageModule {}
