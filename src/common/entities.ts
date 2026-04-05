import { ArticleStatus, UserRole } from './enums';

export interface UserEntity {
  id: string;
  login: string;
  password: string;
  role: UserRole;
  createdAt: number;
  updatedAt: number;
}

export interface ArticleEntity {
  id: string;
  title: string;
  content: string;
  status: ArticleStatus;
  authorId: string | null;
  categoryId: string | null;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface CategoryEntity {
  id: string;
  name: string;
  description: string;
}

export interface CommentEntity {
  id: string;
  content: string;
  articleId: string;
  authorId: string | null;
  createdAt: number;
}

export interface JwtPayload {
  userId: string;
  login: string;
  role: UserRole;
}
