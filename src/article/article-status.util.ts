import { ArticleStatus } from '../common/enums';
import { ValidationError } from '../common/errors/validation.error';

export function assertArticleStatusTransition(
  from: ArticleStatus,
  to: ArticleStatus,
): void {
  if (from === to) {
    return;
  }
  const allowed =
    (from === ArticleStatus.DRAFT && to === ArticleStatus.PUBLISHED) ||
    (from === ArticleStatus.PUBLISHED && to === ArticleStatus.ARCHIVED);
  if (!allowed) {
    throw new ValidationError(
      `Invalid status transition: ${String(from)} to ${String(to)}`,
    );
  }
}
