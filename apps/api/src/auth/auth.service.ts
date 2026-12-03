import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

export const ADMIN_COOKIE = 'behonush_admin';
const SESSION_MS = 1000 * 60 * 60 * 12;

export type AdminRequestUser = {
  id: string;
  email: string;
  sessionId: string;
  csrfToken: string;
};

@Injectable()
export class AuthService {
  private dummyHash = bcrypt.hashSync('behonush-dummy-password', 10);

  constructor(private readonly prisma: PrismaService) {}

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async login(email: string, password: string, res: Response, req?: Request): Promise<{ email: string; csrfToken: string }> {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.adminUser.findUnique({ where: { email: normalized } });
    const hash = user?.passwordHash ?? this.dummyHash;
    const matches = await bcrypt.compare(password, hash);
    if (!user || !matches) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const token = randomBytes(32).toString('hex');
    const csrfToken = randomBytes(32).toString('hex');
    await this.prisma.adminSession.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(token),
        csrfToken,
        expiresAt: new Date(Date.now() + SESSION_MS),
      },
    });
    this.setCookie(res, token, req);
    return { email: user.email, csrfToken };
  }

  async userFromToken(token: string | undefined): Promise<AdminRequestUser | null> {
    if (!token) return null;
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) {
      if (session) {
        await this.prisma.adminSession.delete({ where: { id: session.id } }).catch(() => undefined);
      }
      return null;
    }
    return {
      id: session.user.id,
      email: session.user.email,
      sessionId: session.id,
      csrfToken: session.csrfToken,
    };
  }

  async logout(sessionId: string | undefined, res: Response): Promise<void> {
    if (sessionId) {
      await this.prisma.adminSession.delete({ where: { id: sessionId } }).catch(() => undefined);
    }
    res.clearCookie(ADMIN_COOKIE, this.cookieOptions());
  }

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
