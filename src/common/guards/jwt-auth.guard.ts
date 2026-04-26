import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { isAuthMode } from '../auth-mode';
import { getAccessJwtSecret } from '../jwt-config';
import { UnauthorizedError } from '../errors/unauthorized.error';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (!isAuthMode()) {
      return true;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedError(
        'Authorization header must be Bearer <access_token>',
      );
    }

    const token = header.slice(7);
    try {
      const secret = getAccessJwtSecret(this.configService);
      const payload = this.jwtService.verify(token, { secret });
      (request as Request & { user: unknown }).user = payload;
      return true;
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        throw e;
      }
      throw new UnauthorizedError(
        'Access token is missing, invalid, or expired',
      );
    }
  }
}
