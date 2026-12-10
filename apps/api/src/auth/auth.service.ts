import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { AdminDao } from '../prisma/dao/data-access.dao';
import { clearLoginAttempts, loginAttemptKey, recordLoginFailure, tooManyLoginAttempts } from './login-attempts';
import { isStaffRole, type StaffRole } from './roles';

export const ADMIN_COOKIE = 'behonush_admin';
const SESSION_MS = 1000 * 60 * 60 * 12;

export type AdminRequestUser = {
  id: string;
  email: string;
  role: StaffRole;
  sessionId: string;
  csrfToken: string;
};

/**
 * Sesión de la cuenta de administración.
 * La contraseña se compara con bcrypt, la cookie guarda un token aleatorio y en la base solo queda su huella SHA-256.
 */
@Injectable()
export class AuthService {
  private dummyHash = bcrypt.hashSync('behonush-dummy-password', 10);

  constructor(private readonly adminDao: AdminDao) {}

  /** Huella SHA-256 del token de sesión. El valor en claro no se persiste. */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Abre sesión si el correo y la contraseña coinciden.
   * Si el usuario no existe, igual se compara contra un hash ficticio para no revelar la cuenta por tiempo de respuesta.
   */
  async login(email: string, password: string, res: Response, req?: Request): Promise<{ email: string; role: StaffRole; csrfToken: string }> {
    const normalized = email.trim().toLowerCase();
    const attemptKey = loginAttemptKey(normalized, req?.ip);
    const limit = Number(process.env.LOGIN_THROTTLE_LIMIT || 5);
    const ttl = Number(process.env.LOGIN_THROTTLE_TTL_MS || 600000);
    if (tooManyLoginAttempts(attemptKey, Date.now(), limit, ttl)) {
      throw new HttpException('Demasiados intentos', 429);
    }
    const user = await this.adminDao.findAdminByEmail(normalized);
    const hash = user?.passwordHash ?? this.dummyHash;
    const matches = await bcrypt.compare(password, hash);
    if (!user || !matches) {
      recordLoginFailure(attemptKey, Date.now(), ttl);
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    clearLoginAttempts(attemptKey);
    if (!user.active) {
      throw new UnauthorizedException('Esta cuenta está desactivada');
    }

    const token = randomBytes(32).toString('hex');
    const csrfToken = randomBytes(32).toString('hex');
    await this.adminDao.createSession({
        userId: user.id,
        tokenHash: this.hashToken(token),
        csrfToken,
        expiresAt: new Date(Date.now() + SESSION_MS),
    });
    this.setCookie(res, token, req);
    return { email: user.email, role: this.staffRole(user.role), csrfToken };
  }

  /** Resuelve la sesión a partir de la cookie, o null si falta, no existe o ha caducado. */
  async userFromToken(token: string | undefined): Promise<AdminRequestUser | null> {
    if (!token) return null;
    const session = await this.adminDao.findSessionByToken(this.hashToken(token));
    if (!session || session.expiresAt.getTime() < Date.now() || !session.user.active) {
      if (session) {
        await this.adminDao.deleteSession(session.id).catch(() => undefined);
      }
      return null;
    }
    return {
      id: session.user.id,
      email: session.user.email,
      role: this.staffRole(session.user.role),
      sessionId: session.id,
      csrfToken: session.csrfToken,
    };
  }

  private staffRole(role: string): StaffRole {
    return isStaffRole(role) ? role : 'STAFF';
  }

  /** Borra la sesión del servidor y limpia la cookie. */
  async logout(sessionId: string | undefined, res: Response): Promise<void> {
    if (sessionId) {
      await this.adminDao.deleteSession(sessionId).catch(() => undefined);
    }
    res.clearCookie(ADMIN_COOKIE, this.cookieOptions());
  }

  /** Compara el CSRF recibido con el de la sesión en tiempo constante. */
  assertCsrf(header: string | undefined, expected: string): void {
    if (!header || header.length !== expected.length) {
      throw new UnauthorizedException('Token CSRF no válido');
    }
    const left = Buffer.from(header);
    const right = Buffer.from(expected);
    if (!timingSafeEqual(left, right)) {
      throw new UnauthorizedException('Token CSRF no válido');
    }
  }

  private setCookie(res: Response, token: string, req?: Request): void {
    res.cookie(ADMIN_COOKIE, token, this.cookieOptions(req));
  }

  private cookieOptions(req?: Request) {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.cookieSecure(req),
      path: '/',
      maxAge: SESSION_MS,
    };
  }

  private cookieSecure(req?: Request): boolean {
    const flag = (process.env.COOKIE_SECURE ?? 'auto').toLowerCase();
    if (flag === 'true') return true;
    if (flag === 'false') return false;
    return Boolean(req?.secure);
  }
}
