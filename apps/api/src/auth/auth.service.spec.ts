import { describe, expect, it } from 'vitest';

import { AuthService } from './auth.service';
import { AdminGuard } from './admin.guard';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  it('logs in the seeded admin and returns a signed token', async () => {
    const service = new AuthService(new UsersService());

    const result = await service.login({
      email: 'admin@ai-tools.local',
      password: 'admin123456',
    });

    expect(result.user.email).toBe('admin@ai-tools.local');
    expect(result.user.role).toBe('admin');
    expect(result.accessToken.split('.')).toHaveLength(3);
  });

  it('rejects an incorrect password', async () => {
    const service = new AuthService(new UsersService());

    await expect(
      service.login({
        email: 'admin@ai-tools.local',
        password: 'wrong-password',
      }),
    ).rejects.toThrow('Invalid credentials');
  });
});

describe('AdminGuard', () => {
  it('rejects requests without an authenticated user', () => {
    const guard = new AdminGuard();

    expect(() => guard.requireAdmin()).toThrow('Authentication required');
  });

  it('rejects authenticated non-admin users', () => {
    const guard = new AdminGuard();

    expect(() => guard.requireAdmin({ id: 'user-1', role: 'user' })).toThrow('Admin role required');
  });

  it('allows admin users', () => {
    const guard = new AdminGuard();

    expect(guard.requireAdmin({ id: 'admin-1', role: 'admin' })).toBe(true);
  });
});
