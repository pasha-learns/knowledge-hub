import { CommentEntity } from '../common/entities';

export interface ICommentRepository {
  findAll(): CommentEntity[];
  findById(id: string): CommentEntity | undefined;
  findByArticleId(articleId: string): CommentEntity[];
  create(comment: CommentEntity): CommentEntity;
  delete(id: string): boolean;
  deleteByArticleId(articleId: string): void;
  deleteByAuthorId(authorId: string): void;
}
