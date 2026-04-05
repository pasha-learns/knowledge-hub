import { Injectable } from '@nestjs/common';
import { UserEntity } from '../common/entities';
import { InMemoryStorageService } from './in-memory-storage.service';
import { IUserRepository } from './user.repository.interface';

@Injectable()
export class UserRepositoryMemory implements IUserRepository {
  constructor(private readonly store: InMemoryStorageService) {}

  findAll(): UserEntity[] {
    return [...this.store.users.values()];
  }

  findById(id: string): UserEntity | undefined {
    return this.store.users.get(id);
  }

  findByLogin(login: string): UserEntity | undefined {
    return [...this.store.users.values()].find((u) => u.login === login);
  }

  create(user: UserEntity): UserEntity {
    this.store.users.set(user.id, user);
    return user;
  }

  save(user: UserEntity): UserEntity {
    this.store.users.set(user.id, user);
    return user;
  }

  delete(id: string): boolean {
    return this.store.users.delete(id);
  }

  count(): number {
    return this.store.users.size;
  }
}
