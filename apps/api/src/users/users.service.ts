import { Injectable } from '@nestjs/common';
import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'disabled';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  private readonly users: AppUser[];

  constructor() {
    this.users = [
      {
        id: 'admin-1',
        email: 'admin@ai-tools.local',
        displayName: 'AI Tools Admin',
        role: 'admin',
        status: 'active',
        passwordHash: hashPassword('admin123456', 'seeded-admin-salt'),
      },
    ];
  }

  findByEmail(email: string): AppUser | undefined {
    return this.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  }
}

export function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const hash = pbkdf2Sync(password, salt, 120000, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, expectedHash] = storedHash.split(':');

  if (!salt || !expectedHash) {
    return false;
  }

  const actualHash = pbkdf2Sync(password, salt, 120000, 32, 'sha256');
  const expectedBuffer = Buffer.from(expectedHash, 'hex');

  return expectedBuffer.length === actualHash.length && timingSafeEqual(expectedBuffer, actualHash);
}
