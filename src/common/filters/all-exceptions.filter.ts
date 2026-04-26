import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppLogger } from '../logging/app-logger.service';
import {
  errorTitleForStatus,
  isForbiddenError,
  isNotFoundError,
  isUnauthorizedError,
  isValidationError,
} from '../errors/domain-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    if (isNotFoundError(exception)) {
      this.send(
        res,
        exception.statusCode,
        errorTitleForStatus(exception.statusCode),
        exception.message,
      );
      return;
    }
    if (isValidationError(exception)) {
      this.send(
        res,
        exception.statusCode,
        errorTitleForStatus(exception.statusCode),
        exception.message,
      );
      return;
    }
    if (isUnauthorizedError(exception)) {
      this.send(
        res,
        exception.statusCode,
        errorTitleForStatus(exception.statusCode),
        exception.message,
      );
      return;
    }
    if (isForbiddenError(exception)) {
      this.send(
        res,
        exception.statusCode,
        errorTitleForStatus(exception.statusCode),
        exception.message,
      );
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const resBody = exception.getResponse();
      const message =
        typeof resBody === 'string'
          ? resBody
          : (resBody as { message?: string | string[] })?.message != null
            ? Array.isArray((resBody as { message: string | string[] }).message)
              ? (resBody as { message: string[] }).message.join(', ')
              : (resBody as { message: string }).message
            : exception.message;
      const errLabel =
        typeof resBody === 'object' && resBody && 'error' in resBody
          ? String((resBody as { error: string }).error)
          : errorTitleForStatus(status);
      const line = `${req.method} ${req.url} — ${exception.name}: ${message}`;
      if (status >= 500) {
        this.logger.error(line, exception.stack, AllExceptionsFilter.name);
      } else {
        this.logger.warn(line, AllExceptionsFilter.name);
      }
      this.send(res, status, errLabel, message);
      return;
    }

    const err =
      exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(
      `${req.method} ${req.url} — ${err.name}: ${err.message}`,
      err.stack,
      AllExceptionsFilter.name,
    );
    this.send(
      res,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Internal Server Error',
      'An unexpected error occurred',
    );
  }

  private send(
    res: Response,
    statusCode: number,
    error: string,
    message: string,
  ): void {
    res.status(statusCode).json({ statusCode, error, message });
  }
}
