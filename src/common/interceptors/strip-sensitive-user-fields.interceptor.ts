import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class StripSensitiveUserFieldsInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(map((data) => this.stripValue(data)));
  }

  private stripValue(data: unknown): unknown {
    if (Array.isArray(data)) {
      return data.map((item) => this.stripValue(item));
    }
    if (data && typeof data === 'object' && 'password' in (data as object)) {
      const { password: _p, ...rest } = data as Record<string, unknown>;
      return rest;
    }
    return data;
  }
}
