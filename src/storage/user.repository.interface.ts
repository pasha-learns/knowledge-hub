import { UserEntity } from '../common/entities';

export interface IUserRepository {
  findAll(): UserEntity[];
  findById(id: string): UserEntity | undefined;
  findByLogin(login: string): UserEntity | undefined;
  create(user: UserEntity): UserEntity;
  save(user: UserEntity): UserEntity;
  delete(id: string): boolean;
  count(): number;
}
