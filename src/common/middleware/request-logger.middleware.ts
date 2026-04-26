import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AppLogger } from '../logging/app-logger.service';
import { sanitizeForLog } from '../logging/sanitize-for-log';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  constructor(private readonly logger: AppLogger) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    const { method, originalUrl, body, query } = req;
    const safeQuery = sanitizeForLog(query) as Record<string, unknown>;
    const safeBody = sanitizeForLog(body);
    this.logger.log(
      `Request ${method} ${originalUrl} query=${JSON.stringify(
        safeQuery ?? null,
      )} body=${JSON.stringify(safeBody ?? null)}`,
      'HTTP',
    );
    res.on('finish', () => {
      const ms = Date.now() - start;
      this.logger.log(
        `Response ${method} ${originalUrl} status=${res.statusCode} timeMs=${ms}`,
        'HTTP',
      );
    });
    next();
  }
}
