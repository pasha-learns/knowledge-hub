import { describe, expect, it } from 'vitest';
import { ArticleStatus } from '../common/enums';
import { ValidationError } from '../common/errors/validation.error';
import { assertArticleStatusTransition } from './article-status.util';

describe('assertArticleStatusTransition', () => {
  it('allows idempotent same status', () => {
    expect(() =>
      assertArticleStatusTransition(ArticleStatus.DRAFT, ArticleStatus.DRAFT),
    ).not.toThrow();
  });

  it('allows draft to published', () => {
    expect(() =>
      assertArticleStatusTransition(ArticleStatus.DRAFT, ArticleStatus.PUBLISHED),
    ).not.toThrow();
  });

  it('allows published to archived', () => {
    expect(() =>
      assertArticleStatusTransition(
        ArticleStatus.PUBLISHED,
        ArticleStatus.ARCHIVED,
      ),
    ).not.toThrow();
  });

  it('rejects draft to archived', () => {
    expect(() =>
      assertArticleStatusTransition(ArticleStatus.DRAFT, ArticleStatus.ARCHIVED),
    ).toThrow(ValidationError);
  });

  it('rejects published to draft', () => {
    expect(() =>
      assertArticleStatusTransition(ArticleStatus.PUBLISHED, ArticleStatus.DRAFT),
    ).toThrow(ValidationError);
  });

  it('rejects archived to published', () => {
    expect(() =>
      assertArticleStatusTransition(
        ArticleStatus.ARCHIVED,
        ArticleStatus.PUBLISHED,
      ),
    ).toThrow(ValidationError);
  });
});
