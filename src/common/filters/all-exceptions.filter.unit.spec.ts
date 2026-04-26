import { HttpException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AppLogger } from '../logging/app-logger.service';
import { ForbiddenError } from '../errors/forbidden.error';
import { NotFoundError } from '../errors/not-found.error';
import { UnauthorizedError } from '../errors/unauthorized.error';
import { ValidationError } from '../errors/validation.error';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const host = (res: { status: ReturnType<typeof vi.fn>; json: typeof vi.fn }) =>
    ({
      switchToHttp: () => ({
        getResponse: () => res,
        getRequest: () => ({ method: 'GET', url: '/t' }),
      }),
    }) as any;

  it('maps NotFoundError to 404 and json shape', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new NotFoundError('x'), host(res));
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        error: 'Not Found',
        message: 'x',
      }),
    );
  });

  it('maps ValidationError to 400', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new ValidationError('bad'), host(res));
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('maps HttpException', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new NotFoundException('gone'), host(res));
    expect(res.status).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalled();
  });

  it('maps generic Error to 500 with rubric message', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new Error('boom'), host(res));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    });
  });

  it('maps ForbiddenError', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new ForbiddenError('no'), host(res));
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('maps UnauthorizedError', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(new UnauthorizedError('no token'), host(res));
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('4xx HttpException uses warn on logger', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(
      new HttpException('x', 400) as any,
      host(res),
    );
    expect(log.warn).toHaveBeenCalled();
  });

  it('5xx HttpException uses error on logger', () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const log = { error: vi.fn(), warn: vi.fn() } as unknown as AppLogger;
    const f = new AllExceptionsFilter(log);
    f.catch(
      new HttpException('oops', 500) as any,
      host(res),
    );
    expect(log.error).toHaveBeenCalled();
  });
});
