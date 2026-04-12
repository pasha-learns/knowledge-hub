import { CommentEntity } from '../common/entities';
import { CommentListQueryDto } from '../comment/dto/comment-list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

export interface ICommentRepository {
  findManyByArticle(
    query: CommentListQueryDto,
  ): Promise<CommentEntity[] | PaginatedResult<CommentEntity>>;
  findById(id: string): Promise<CommentEntity | undefined>;
  create(comment: CommentEntity): Promise<CommentEntity>;
  delete(id: string): Promise<boolean>;
}
