import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UserRole } from '../../common/enums';
import { CreateUserDto } from './create-user.dto';

describe('CreateUserDto', () => {
  it('fails when required fields missing', async () => {
    const dto = plainToInstance(CreateUserDto, {});
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('fails on invalid role enum', async () => {
    const dto = plainToInstance(CreateUserDto, {
      login: 'a',
      password: 'b',
      role: 'kings',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'role')).toBe(true);
  });

  it('passes for valid payload', async () => {
    const dto = plainToInstance(CreateUserDto, {
      login: 'a',
      password: 'b',
      role: UserRole.EDITOR,
    });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});
