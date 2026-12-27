import { createHash } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import type { AdminDao } from '../prisma/dao/data-access.dao';

describe('AuthService', () => {
  const originalCookieSecure = process.env.COOKIE_SECURE;
  let findAdminByEmail: jest.Mock;
  let createSession: jest.Mock;
  let findSessionByToken: jest.Mock;
  let deleteSession: jest.Mock;
  let service: AuthService;

  beforeEach(() => {
    process.env.COOKIE_SECURE = 'false';
    findAdminByEmail = jest.fn();
    createSession = jest.fn().mockResolvedValue({ id: 'session-1' });
    findSessionByToken = jest.fn();
    deleteSession = jest.fn().mockResolvedValue({ id: 'session-1' });
    service = new AuthService({
      findAdminByEmail,
      createSession,
      findSessionByToken,
      deleteSession,
    } as unknown as AdminDao);
  });

  afterAll(() => {
    if (originalCookieSecure === undefined) delete process.env.COOKIE_SECURE;
    else process.env.COOKIE_SECURE = originalCookieSecure;
  });

  it('resume el token de sesión con SHA-256 y no guarda el valor en claro', () => {
    const token = 'token-de-sesion';
    expect(service.hashToken(token)).toBe(createHash('sha256').update(token).digest('hex'));
    expect(service.hashToken(token)).not.toBe(token);
  });

  it('rechaza el acceso si el correo no existe y no abre sesión', async () => {
    findAdminByEmail.mockResolvedValue(null);
    const res = { cookie: jest.fn() } as unknown as Response;

    await expect(service.login('nadie@behonush.test', 'clave-incorrecta', res)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(createSession).not.toHaveBeenCalled();
    expect((res.cookie as jest.Mock)).not.toHaveBeenCalled();
  });

  it('abre sesión con cookie httpOnly cuando la contraseña coincide', async () => {
    const password = 'clave-correcta-12';
    findAdminByEmail.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@behonush.test',
      role: 'ADMIN',
      active: true,
      passwordHash: bcrypt.hashSync(password, 4),
    });
    const res = { cookie: jest.fn() } as unknown as Response;

    const result = await service.login('  Admin@Behonush.test ', password, res);

    expect(findAdminByEmail).toHaveBeenCalledWith('admin@behonush.test');
    expect(result.email).toBe('admin@behonush.test');
    expect(result.role).toBe('ADMIN');
    expect(result.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    const session = createSession.mock.calls[0][0];
    expect(session.userId).toBe('admin-1');
    expect(session.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(session.csrfToken).toBe(result.csrfToken);
    expect((res.cookie as jest.Mock).mock.calls[0][2]).toMatchObject({ httpOnly: true, sameSite: 'lax', secure: false });
  });

  it('rechaza una contraseña correcta si la cuenta está desactivada', async () => {
    const password = 'clave-correcta-12';
    findAdminByEmail.mockResolvedValue({
      id: 'admin-1',
      email: 'staff.taller@example.com',
      role: 'STAFF',
      active: false,
      passwordHash: bcrypt.hashSync(password, 4),
    });
    const res = { cookie: jest.fn() } as unknown as Response;

    await expect(service.login('staff.taller@example.com', password, res)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(createSession).not.toHaveBeenCalled();
  });

  it('descarta una sesión caducada', async () => {
    findSessionByToken.mockResolvedValue({
      id: 'session-vieja',
      expiresAt: new Date(Date.now() - 1000),
      csrfToken: 'csrf',
      user: { id: 'admin-1', email: 'admin@behonush.test' },
    });

    await expect(service.userFromToken('token-caducado')).resolves.toBeNull();
    expect(deleteSession).toHaveBeenCalledWith('session-vieja');
  });

  it('acepta el CSRF esperado y rechaza uno distinto', () => {
    const expected = 'a'.repeat(32);
    expect(() => service.assertCsrf(expected, expected)).not.toThrow();
    expect(() => service.assertCsrf('b'.repeat(32), expected)).toThrow(UnauthorizedException);
    expect(() => service.assertCsrf('corto', expected)).toThrow(UnauthorizedException);
  });
});
