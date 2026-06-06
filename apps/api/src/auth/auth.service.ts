import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'node:crypto';

import { UsersService, verifyPassword, type AppUser } from '../users/users.service';

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: AppUser['role'];
}

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async login(input: LoginInput) {
    const user = this.usersService.findByEmail(input.email);

    if (!user || user.status !== 'active' || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const safeUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };

    return {
      accessToken: signJwt({
        sub: user.id,
        email: user.email,
        role: user.role,
      }),
      user: safeUser,
    };
  }
}

function signJwt(payload: Record<string, string>) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + 60 * 60 * 8,
  };

  const encodedHeader = base64Url(JSON.stringify(header));
  const encodedPayload = base64Url(JSON.stringify(fullPayload));
  const signature = createHmac('sha256', process.env.JWT_SECRET ?? 'dev-only-jwt-secret')
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function base64Url(value: string) {
  return Buffer.from(value).toString('base64url');
}
