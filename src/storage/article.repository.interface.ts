import { ArticleEntity } from '../common/entities';

export interface IArticleRepository {
  findAll(): ArticleEntity[];
  findById(id: string): ArticleEntity | undefined;
  create(article: ArticleEntity): ArticleEntity;
  save(article: ArticleEntity): ArticleEntity;
  delete(id: string): boolean;
}
