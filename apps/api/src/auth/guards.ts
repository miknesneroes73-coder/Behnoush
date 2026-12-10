import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ADMIN_COOKIE, AuthService, type AdminRequestUser } from './auth.service';

export type AdminRequest = Request & { admin?: AdminRequestUser };

/**
 * Deja pasar solo peticiones con una sesión de administración vigente
 * y deja el usuario en `request.admin`.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = request.cookies?.[ADMIN_COOKIE] as string | undefined;
    const admin = await this.auth.userFromToken(token);
    if (!admin) {
      throw new UnauthorizedException('Necesitas iniciar sesión');
    }
    request.admin = admin;
    return true;
  }
}

/**
 * Exige el token CSRF en métodos que modifican datos.
 * GET, HEAD y OPTIONS quedan exentos.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
    const header = request.header('x-csrf-token');
    const expected = request.admin?.csrfToken;
    if (!header || !expected || header.length !== expected.length) {
      throw new ForbiddenException('Token CSRF no válido');
    }
    const left = Buffer.from(header);
    const right = Buffer.from(expected);
    if (left.length !== right.length || !timingSafeEqual(left, right)) {
      throw new ForbiddenException('Token CSRF no válido');
    }
    return true;
  }
}
