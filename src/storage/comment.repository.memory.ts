import { Injectable } from '@nestjs/common';
import { CommentEntity } from '../common/entities';
import { InMemoryStorageService } from './in-memory-storage.service';
import { ICommentRepository } from './comment.repository.interface';

@Injectable()
export class CommentRepositoryMemory implements ICommentRepository {
  constructor(private readonly store: InMemoryStorageService) {}

  findAll(): CommentEntity[] {
    return [...this.store.comments.values()];
  }

  findById(id: string): CommentEntity | undefined {
    return this.store.comments.get(id);
  }

  findByArticleId(articleId: string): CommentEntity[] {
    return [...this.store.comments.values()].filter(
      (c) => c.articleId === articleId,
    );
  }

  create(comment: CommentEntity): CommentEntity {
    this.store.comments.set(comment.id, comment);
    return comment;
  }

  delete(id: string): boolean {
    return this.store.comments.delete(id);
  }

  deleteByArticleId(articleId: string): void {
    for (const [id, c] of this.store.comments) {
      if (c.articleId === articleId) {
        this.store.comments.delete(id);
      }
    }
  }

  deleteByAuthorId(authorId: string): void {
    for (const [id, c] of this.store.comments) {
      if (c.authorId === authorId) {
        this.store.comments.delete(id);
      }
    }
  }
}
