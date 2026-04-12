import { ArticleStatus, UserRole } from '../common/enums';
import {
  ArticleEntity,
  CategoryEntity,
  CommentEntity,
  UserEntity,
} from '../common/entities';

type PrismaArticleRow = {
  id: string;
  title: string;
  content: string;
  status: string;
  authorId: string | null;
  categoryId: string | null;
  createdAt: Date;
  updatedAt: Date;
  tags: { name: string }[];
};

export function mapUser(row: {
  id: string;
  login: string;
  password: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}): UserEntity {
  return {
    id: row.id,
    login: row.login,
    password: row.password,
    role: row.role as UserRole,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export function mapCategory(row: {
  id: string;
  name: string;
  description: string;
}): CategoryEntity {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
  };
}

export function mapComment(row: {
  id: string;
  content: string;
  createdAt: Date;
  articleId: string;
  authorId: string | null;
}): CommentEntity {
  return {
    id: row.id,
    content: row.content,
    articleId: row.articleId,
    authorId: row.authorId,
    createdAt: row.createdAt.getTime(),
  };
}

export function mapArticle(row: PrismaArticleRow): ArticleEntity {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    status: row.status as ArticleStatus,
    authorId: row.authorId,
    categoryId: row.categoryId,
    tags: row.tags.map((t) => t.name),
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}
