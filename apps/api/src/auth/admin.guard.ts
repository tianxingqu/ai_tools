import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';

import { AuthService } from './auth.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: { id: string; role: string } }>();
    const token = extractBearerToken(request.headers.authorization);
    const user = this.authService.verifyAccessToken(token);
    request.user = user;

    return this.requireAdmin(user);
  }

  requireAdmin(user?: { id: string; role: string }) {
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (user.role !== 'admin') {
      throw new ForbiddenException('Admin role required');
    }

    return true;
  }
}

function extractBearerToken(authorization?: string) {
  if (!authorization?.startsWith('Bearer ')) {
    throw new UnauthorizedException('Authentication required');
  }

  return authorization.slice('Bearer '.length);
}
