import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ArticleStatus } from '../../common/enums';
import { CreateArticleDto } from './create-article.dto';

describe('CreateArticleDto', () => {
  it('fails when title missing', async () => {
    const dto = plainToInstance(CreateArticleDto, { content: 'c' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'title')).toBe(true);
  });

  it('fails on invalid status enum', async () => {
    const dto = plainToInstance(CreateArticleDto, {
      title: 't',
      content: 'c',
      status: 'invalid' as any,
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'status')).toBe(true);
  });

  it('valid payload passes', async () => {
    const dto = plainToInstance(CreateArticleDto, {
      title: 't',
      content: 'c',
      status: ArticleStatus.DRAFT,
    });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});
