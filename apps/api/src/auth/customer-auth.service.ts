import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { CustomerDao } from '../prisma/dao/data-access.dao';
import { AuthService } from './auth.service';

export const CUSTOMER_COOKIE = 'behonush_customer';
const SESSION_MS = 1000 * 60 * 60 * 12;

export type CustomerRequestUser = {
  id: string;
  email: string;
  name: string;
  sessionId: string;
  csrfToken: string;
};

/**
 * Cuenta de cliente de la tienda.
 * La sesión va en otra cookie que la del panel y no concede permisos de administración.
 */
@Injectable()
export class CustomerAuthService {
  private dummyHash = bcrypt.hashSync('behonush-customer-dummy', 10);

  constructor(
    private readonly customers: CustomerDao,
    private readonly auth: AuthService,
  ) {}

  /** Crea la cuenta y abre sesión. */
  async register(name: string, email: string, password: string, res: Response, req?: Request) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.customers.findByEmail(normalized);
    if (existing) throw new ConflictException('Ya hay una cuenta con ese correo');
    const customer = await this.customers.create({
      email: normalized,
      name: name.trim(),
      passwordHash: await bcrypt.hash(password, 10),
      active: true,
    });
    return this.openSession(customer, res, req);
  }

  /** Abre sesión si el correo, la contraseña y el estado activo coinciden. */
  async login(email: string, password: string, res: Response, req?: Request) {
    const normalized = email.trim().toLowerCase();
    const customer = await this.customers.findByEmail(normalized);
    const hash = customer?.passwordHash ?? this.dummyHash;
    const matches = await bcrypt.compare(password, hash);
    if (!customer || !matches) throw new UnauthorizedException('Correo o contraseña incorrectos');
    if (!customer.active) throw new UnauthorizedException('Esta cuenta está desactivada');
    return this.openSession(customer, res, req);
  }

  /** Resuelve la cookie de cliente, o null si falta, caduca o está desactivada. */
  async userFromToken(token: string | undefined): Promise<CustomerRequestUser | null> {
    if (!token) return null;
    const session = await this.customers.findSessionByToken(this.auth.hashToken(token));
    if (!session || session.expiresAt.getTime() < Date.now() || !session.customer.active) {
      if (session) await this.customers.deleteSession(session.id).catch(() => undefined);
      return null;
    }
    return {
      id: session.customer.id,
      email: session.customer.email,
      name: session.customer.name,
      sessionId: session.id,
      csrfToken: session.csrfToken,
    };
  }

  /** Cierra la sesión de cliente. */
  async logout(sessionId: string | undefined, res: Response): Promise<void> {
    if (sessionId) await this.customers.deleteSession(sessionId).catch(() => undefined);
    res.clearCookie(CUSTOMER_COOKIE, this.cookieOptions());
  }

  private async openSession(
    customer: { id: string; email: string; name: string },
    res: Response,
    req?: Request,
  ) {
    const token = randomBytes(32).toString('hex');
    const csrfToken = randomBytes(32).toString('hex');
    await this.customers.createSession({
      customerId: customer.id,
      tokenHash: this.auth.hashToken(token),
      csrfToken,
      expiresAt: new Date(Date.now() + SESSION_MS),
    });
    res.cookie(CUSTOMER_COOKIE, token, this.cookieOptions(req));
    return { email: customer.email, name: customer.name, csrfToken };
  }

  private cookieOptions(req?: Request) {
    const flag = (process.env.COOKIE_SECURE ?? 'auto').toLowerCase();
    const secure = flag === 'true' ? true : flag === 'false' ? false : Boolean(req?.secure);
    return { httpOnly: true, sameSite: 'lax' as const, secure, path: '/', maxAge: SESSION_MS };
  }
}
