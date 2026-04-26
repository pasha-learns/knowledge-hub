import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { UserService } from '../user/user.service';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { UnauthorizedError } from '../common/errors/unauthorized.error';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../common/enums';
import { JwtPayload } from '../common/entities';
import { PrismaService } from '../prisma/prisma.service';
import {
  getAccessJwtSecret,
  getAccessTokenTtl,
  getRefreshJwtSecret,
  getRefreshTokenTtl,
} from '../common/jwt-config';

type VerifiedRefreshPayload = JwtPayload & { jti?: string; exp?: number };

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async signup(dto: SignupDto) {
    const rounds = Number(this.configService.get('CRYPT_SALT', 10));
    const isFirst = (await this.userService.countUsers()) === 0;
    const role = isFirst ? UserRole.ADMIN : UserRole.VIEWER;
    const passwordHash = await bcrypt.hash(dto.password, rounds);
    const now = Date.now();
    const user = await this.userService.createRaw({
      id: randomUUID(),
      login: dto.login,
      password: passwordHash,
      role,
      createdAt: now,
      updatedAt: now,
    });
    return this.userService.toPublicUser(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userService.findByLoginInternal(dto.login);
    if (!user) {
      throw new ForbiddenError('Invalid login or password');
    }
    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      throw new ForbiddenError('Invalid login or password');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string | undefined) {
    if (refreshToken === undefined || refreshToken === '') {
      throw new UnauthorizedError('refreshToken is required in the body');
    }
    const refreshSecret = getRefreshJwtSecret(this.configService);
    try {
      const payload = this.jwtService.verify<VerifiedRefreshPayload>(
        refreshToken,
        {
          secret: refreshSecret,
        },
      );
      if (payload.jti) {
        const revoked = await this.prisma.revokedRefreshToken.findUnique({
          where: { jti: payload.jti },
        });
        if (revoked) {
          throw new ForbiddenError('Refresh token has been revoked');
        }
      }
      const user = await this.userService.findByIdInternal(payload.userId);
      if (!user) {
        throw new ForbiddenError('Refresh token is no longer valid');
      }
      return this.issueTokens(user);
    } catch (e) {
      if (e instanceof ForbiddenError) {
        throw e;
      }
      throw new ForbiddenError('Refresh token is invalid or expired');
    }
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (refreshToken === undefined || refreshToken === '') {
      throw new UnauthorizedError('refreshToken is required in the body');
    }
    const refreshSecret = getRefreshJwtSecret(this.configService);
    try {
      const payload = this.jwtService.verify<VerifiedRefreshPayload>(
        refreshToken,
        {
          secret: refreshSecret,
        },
      );
      if (payload.jti) {
        const expiresAt =
          payload.exp !== undefined ? new Date(payload.exp * 1000) : new Date();
        await this.prisma.revokedRefreshToken.upsert({
          where: { jti: payload.jti },
          create: { jti: payload.jti, expiresAt },
          update: { expiresAt },
        });
      }
    } catch {
      throw new ForbiddenError('Refresh token is invalid or expired');
    }
  }

  private issueTokens(user: { id: string; login: string; role: UserRole }): {
    accessToken: string;
    refreshToken: string;
  } {
    const jwtPayload: JwtPayload = {
      userId: user.id,
      login: user.login,
      role: user.role,
    };
    const accessSecret = getAccessJwtSecret(this.configService);
    const refreshSecret = getRefreshJwtSecret(this.configService);
    const accessExp = getAccessTokenTtl(this.configService);
    const refreshExp = getRefreshTokenTtl(this.configService);
    const accessToken = this.jwtService.sign(jwtPayload, {
      secret: accessSecret,
      expiresIn:
        accessExp as `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'y'}`,
    });
    const refreshJti = randomUUID();
    const refreshToken = this.jwtService.sign(jwtPayload, {
      secret: refreshSecret,
      expiresIn:
        refreshExp as `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'y'}`,
      jwtid: refreshJti,
    });
    return { accessToken, refreshToken };
  }
}
