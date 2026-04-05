import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums';
import { JwtPayload, UserEntity } from '../common/entities';
import { isAuthMode } from '../common/auth-mode';
import { IUserRepository } from '../storage/user.repository.interface';
import { USER_REPOSITORY } from '../storage/repository.tokens';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserBodyDto } from './dto/update-user-body.dto';
import { IArticleRepository } from '../storage/article.repository.interface';
import { ICommentRepository } from '../storage/comment.repository.interface';
import { ARTICLE_REPOSITORY, COMMENT_REPOSITORY } from '../storage/repository.tokens';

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
    @Inject(ARTICLE_REPOSITORY) private readonly articles: IArticleRepository,
    @Inject(COMMENT_REPOSITORY) private readonly comments: ICommentRepository,
    private readonly configService: ConfigService,
  ) {}

  countUsers(): number {
    return this.users.count();
  }

  findByLoginInternal(login: string): UserEntity | undefined {
    return this.users.findByLogin(login);
  }

  findByIdInternal(id: string): UserEntity | undefined {
    return this.users.findById(id);
  }

  toPublicUser(user: UserEntity): PublicUser {
    const { password: _p, ...rest } = user;
    return rest;
  }

  createRaw(entity: UserEntity): UserEntity {
    if (this.users.findByLogin(entity.login)) {
      throw new ConflictException();
    }
    return this.users.create(entity);
  }

  findAll(): PublicUser[] {
    return this.users.findAll().map((u) => this.toPublicUser(u));
  }

  findById(id: string): PublicUser {
    const user = this.users.findById(id);
    if (!user) {
      throw new NotFoundException();
    }
    return this.toPublicUser(user);
  }

  async create(dto: CreateUserDto, actor?: JwtPayload): Promise<PublicUser> {
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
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
    this.users.create(user);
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
    const passwordPair = dto.oldPassword !== undefined && dto.newPassword !== undefined;
    if (!roleOnly && !passwordPair) {
      throw new BadRequestException();
    }
    if (passwordPair && dto.role !== undefined) {
      throw new BadRequestException();
    }

    const user = this.users.findById(id);
    if (!user) {
      throw new NotFoundException();
    }

    if (roleOnly) {
      if (!isAuthMode()) {
        throw new BadRequestException();
      }
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
      user.role = dto.role;
      user.updatedAt = Date.now();
      this.users.save(user);
      return this.toPublicUser(user);
    }

    if (isAuthMode()) {
      const isAdmin = actor?.role === UserRole.ADMIN;
      const isSelf = actor?.userId === id;
      if (!isAdmin && !isSelf) {
        throw new ForbiddenException();
      }
    }

    const match = await bcrypt.compare(dto.oldPassword ?? '', user.password);
    if (!match) {
      throw new ForbiddenException();
    }
    const rounds = Number(this.configService.get('CRYPT_SALT', 10));
    user.password = await bcrypt.hash(dto.newPassword ?? '', rounds);
    user.updatedAt = Date.now();
    this.users.save(user);
    return this.toPublicUser(user);
  }

  delete(id: string, actor?: JwtPayload): void {
    const user = this.users.findById(id);
    if (!user) {
      throw new NotFoundException();
    }
    if (isAuthMode()) {
      if (!actor || actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException();
      }
    }
    for (const article of this.articles.findAll()) {
      if (article.authorId === id) {
        article.authorId = null;
        article.updatedAt = Date.now();
        this.articles.save(article);
      }
    }
    this.comments.deleteByAuthorId(id);
    this.users.delete(id);
  }
}
