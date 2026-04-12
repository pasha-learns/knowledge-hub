import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { UserService } from '../user/user.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../common/enums';
import { JwtPayload } from '../common/entities';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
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
      throw new ForbiddenException();
    }
    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      throw new ForbiddenException();
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string | undefined) {
    if (refreshToken === undefined || refreshToken === '') {
      throw new UnauthorizedException();
    }
    const refreshSecret = this.configService.getOrThrow<string>(
      'JWT_SECRET_REFRESH_KEY',
    );
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: refreshSecret,
      });
      const user = await this.userService.findByIdInternal(payload.userId);
      if (!user) {
        throw new ForbiddenException();
      }
      return this.issueTokens(user);
    } catch {
      throw new ForbiddenException();
    }
  }

  private issueTokens(user: {
    id: string;
    login: string;
    role: UserRole;
  }): { accessToken: string; refreshToken: string } {
    const jwtPayload: JwtPayload = {
      userId: user.id,
      login: user.login,
      role: user.role,
    };
    const accessSecret = this.configService.getOrThrow<string>('JWT_SECRET_KEY');
    const refreshSecret = this.configService.getOrThrow<string>(
      'JWT_SECRET_REFRESH_KEY',
    );
    const accessExp = this.configService.getOrThrow<string>('TOKEN_EXPIRE_TIME');
    const refreshExp = this.configService.getOrThrow<string>(
      'TOKEN_REFRESH_EXPIRE_TIME',
    );
    const accessToken = this.jwtService.sign(jwtPayload, {
      secret: accessSecret,
      expiresIn: accessExp as `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'y'}`,
    });
    const refreshToken = this.jwtService.sign(jwtPayload, {
      secret: refreshSecret,
      expiresIn: refreshExp as `${number}${'ms' | 's' | 'm' | 'h' | 'd' | 'w' | 'y'}`,
    });
    return { accessToken, refreshToken };
  }
}
