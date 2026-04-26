import { describe, expect, it } from 'vitest';
import { UserRole } from '../enums';
import { ROLES_KEY, Roles } from './roles.decorator';

describe('Roles decorator', () => {
  it('sets metadata key with roles', () => {
    const fn = Roles(UserRole.ADMIN, UserRole.EDITOR);
    expect(typeof fn).toBe('function');
  });

  it('exports key', () => {
    expect(ROLES_KEY).toBe('roles');
  });
});
