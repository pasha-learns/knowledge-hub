import { UserEntity } from '../common/entities';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PaginatedResult } from '../common/dto/list-query.dto';

export interface IUserRepository {
  findMany(
    query: ListQueryDto,
  ): Promise<UserEntity[] | PaginatedResult<UserEntity>>;
  findById(id: string): Promise<UserEntity | undefined>;
  findByLogin(login: string): Promise<UserEntity | undefined>;
  create(user: UserEntity): Promise<UserEntity>;
  save(user: UserEntity): Promise<UserEntity>;
  delete(id: string): Promise<boolean>;
  count(): Promise<number>;
}
