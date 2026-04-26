import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../enums';
import { JwtPayload } from '../entities';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { ForbiddenError } from '../errors/forbidden.error';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<{ user?: JwtPayload }>();
    const role = request.user?.role;
    if (role == null) {
      throw new ForbiddenError();
    }
    if (!requiredRoles.includes(role)) {
      throw new ForbiddenError();
    }
    return true;
  }
}
