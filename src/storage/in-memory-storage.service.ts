import { Injectable } from '@nestjs/common';
import {
  ArticleEntity,
  CategoryEntity,
  CommentEntity,
  UserEntity,
} from '../common/entities';

@Injectable()
export class InMemoryStorageService {
  readonly users = new Map<string, UserEntity>();
  readonly articles = new Map<string, ArticleEntity>();
  readonly categories = new Map<string, CategoryEntity>();
  readonly comments = new Map<string, CommentEntity>();
}
