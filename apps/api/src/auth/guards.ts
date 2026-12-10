import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ADMIN_COOKIE, AuthService, type AdminRequestUser } from './auth.service';
import { CUSTOMER_COOKIE, CustomerAuthService, type CustomerRequestUser } from './customer-auth.service';
import { roleAllowed, type StaffRole } from './roles';

export const ROLES_KEY = 'staffRoles';

/** Limita una ruta de panel a los roles indicados. Va detrás de {@link AdminGuard}. */
export const Roles = (...roles: StaffRole[]) => SetMetadata(ROLES_KEY, roles);

export type AdminRequest = Request & { admin?: AdminRequestUser };
export type CustomerRequest = Request & { customer?: CustomerRequestUser };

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
    const request = context.switchToHttp().getRequest<AdminRequest & CustomerRequest>();
    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
    const header = request.header('x-csrf-token');
    const expected = request.admin?.csrfToken ?? request.customer?.csrfToken;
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

/**
 * Exige que el rol de la sesión esté entre los declarados con {@link Roles}.
 * Si la ruta no declara roles, cualquier cuenta de panel activa puede pasar.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<StaffRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!allowed?.length) return true;
    const request = context.switchToHttp().getRequest<AdminRequest>();
    if (!roleAllowed(request.admin?.role, allowed)) {
      throw new ForbiddenException('No tienes permiso para esta zona');
    }
    return true;
  }
}

/** Sesión de cliente de la tienda. No abre el panel. */
@Injectable()
export class CustomerGuard implements CanActivate {
  constructor(private readonly customers: CustomerAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CustomerRequest>();
    const token = request.cookies?.[CUSTOMER_COOKIE] as string | undefined;
    const customer = await this.customers.userFromToken(token);
    if (!customer) throw new UnauthorizedException('Necesitas iniciar sesión');
    request.customer = customer;
    return true;
  }
}
