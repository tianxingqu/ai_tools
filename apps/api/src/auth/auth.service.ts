import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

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

  verifyAccessToken(token: string): AuthenticatedUser {
    const payload = verifyJwt(token);
    const user = this.usersService.findByEmail(String(payload.email ?? ''));

    if (!user || user.status !== 'active' || user.id !== payload.sub) {
      throw new UnauthorizedException('Invalid token');
    }

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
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

function verifyJwt(token: string) {
  const [encodedHeader, encodedPayload, signature] = token.split('.');

  if (!encodedHeader || !encodedPayload || !signature) {
    throw new UnauthorizedException('Invalid token');
  }

  const expectedSignature = createHmac('sha256', process.env.JWT_SECRET ?? 'dev-only-jwt-secret')
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (signatureBuffer.length !== expectedBuffer.length || !timingSafeEqual(signatureBuffer, expectedBuffer)) {
    throw new UnauthorizedException('Invalid token');
  }

  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Record<string, unknown>;
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  if (exp <= Math.floor(Date.now() / 1000)) {
    throw new UnauthorizedException('Token expired');
  }

  return payload;
}

function base64Url(value: string) {
  return Buffer.from(value).toString('base64url');
}
