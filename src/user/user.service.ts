import { ConflictException, Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { JwtPayload, UserEntity } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { ForbiddenError } from '../common/errors/forbidden.error';
import { NotFoundError } from '../common/errors/not-found.error';
import { ValidationError } from '../common/errors/validation.error';
import { IUserRepository } from '../storage/user.repository.interface';
import { USER_REPOSITORY } from '../storage/repository.tokens';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserBodyDto } from './dto/update-user-body.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

export interface PublicUser {
  id: string;
  login: string;
  role: UserRole;
  createdAt: number;
  updatedAt: number;
}

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    private readonly configService: ConfigService,
  ) {}

  async countUsers(): Promise<number> {
    return this.users.count();
  }

  async findByLoginInternal(login: string): Promise<UserEntity | undefined> {
    return this.users.findByLogin(login);
  }

  async findByIdInternal(id: string): Promise<UserEntity | undefined> {
    return this.users.findById(id);
  }

  toPublicUser(user: UserEntity): PublicUser {
    return {
      id: user.id,
      login: user.login,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async createRaw(entity: UserEntity): Promise<UserEntity> {
    const existing = await this.users.findByLogin(entity.login);
    if (existing) {
      throw new ValidationError('Login is already taken');
    }
    return this.users.create(entity);
  }

  async findAll(
    query: ListQueryDto,
  ): Promise<PublicUser[] | PaginatedResult<PublicUser>> {
    const result = await this.users.findMany(query);
    if (Array.isArray(result)) {
      return result.map((u) => this.toPublicUser(u));
    }
    return {
      ...result,
      data: result.data.map((u) => this.toPublicUser(u)),
    };
  }

  async findById(id: string): Promise<PublicUser> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundError();
    }
    return this.toPublicUser(user);
  }

  async create(dto: CreateUserDto, actor?: JwtPayload): Promise<PublicUser> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const duplicate = await this.users.findByLogin(dto.login);
    if (duplicate) {
      throw new ConflictException();
    }
    const rounds = Number(this.configService.get('CRYPT_SALT', 10));
    const now = Date.now();
    const role = dto.role ?? UserRole.VIEWER;
    const passwordHash = await bcrypt.hash(dto.password, rounds);
    const user: UserEntity = {
      id: randomUUID(),
      login: dto.login,
      password: passwordHash,
      role,
      createdAt: now,
      updatedAt: now,
    };
    await this.users.create(user);
    return this.toPublicUser(user);
  }

  async update(
    id: string,
    dto: UpdateUserBodyDto,
    actor?: JwtPayload,
  ): Promise<PublicUser> {
    const roleOnly =
      dto.role !== undefined &&
      dto.oldPassword === undefined &&
      dto.newPassword === undefined;
    const passwordPair =
      dto.oldPassword !== undefined && dto.newPassword !== undefined;
    if (!roleOnly && !passwordPair) {
      throw new ValidationError();
    }
    if (passwordPair && dto.role !== undefined) {
      throw new ValidationError();
    }

    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundError();
    }

    if (roleOnly) {
      if (!isAuthMode()) {
        throw new ValidationError();
      }
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
      user.role = dto.role;
      user.updatedAt = Date.now();
      await this.users.save(user);
      return this.toPublicUser(user);
    }

    if (isAuthMode()) {
      const isAdmin = actor?.role === UserRole.ADMIN;
      const isSelf = actor?.userId === id;
      if (!isAdmin && !isSelf) {
        throw new ForbiddenError();
      }
    }

    const match = await bcrypt.compare(dto.oldPassword ?? '', user.password);
    if (!match) {
      throw new ForbiddenError();
    }
    const rounds = Number(this.configService.get('CRYPT_SALT', 10));
    user.password = await bcrypt.hash(dto.newPassword ?? '', rounds);
    user.updatedAt = Date.now();
    await this.users.save(user);
    return this.toPublicUser(user);
  }

  async delete(id: string, actor?: JwtPayload): Promise<void> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundError();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenError();
      }
    }
    const ok = await this.users.delete(id);
    if (!ok) {
      throw new NotFoundError();
    }
  }
}
