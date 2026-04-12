import { ArticleEntity } from '../common/entities';
import { ArticleQueryDto } from '../article/dto/article-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

export interface IArticleRepository {
  findById(id: string): Promise<ArticleEntity | undefined>;
  findMany(
    query: ArticleQueryDto,
  ): Promise<ArticleEntity[] | PaginatedResult<ArticleEntity>>;
  create(article: ArticleEntity): Promise<ArticleEntity>;
  save(article: ArticleEntity): Promise<ArticleEntity>;
  delete(id: string): Promise<boolean>;
}
