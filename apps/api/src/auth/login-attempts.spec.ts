import { clearLoginAttempts, loginAttemptKey, recordLoginFailure, tooManyLoginAttempts } from './login-attempts';

describe('intentos de acceso', () => {
  const key = loginAttemptKey('Admin@Behonush.test', '203.0.113.8');

  afterEach(() => clearLoginAttempts(key));

  it('bloquea el correo y la IP después del límite, sin mirar cabeceras', () => {
    const now = 1_000_000;
    expect(tooManyLoginAttempts(key, now, 3, 60_000)).toBe(false);
    recordLoginFailure(key, now, 60_000);
    recordLoginFailure(key, now + 1, 60_000);
    recordLoginFailure(key, now + 2, 60_000);
    expect(tooManyLoginAttempts(key, now + 3, 3, 60_000)).toBe(true);
    expect(loginAttemptKey('Admin@Behonush.test', '203.0.113.8')).toBe(key);
    expect(loginAttemptKey('Admin@Behonush.test', '198.51.100.4')).not.toBe(key);
  });
});
