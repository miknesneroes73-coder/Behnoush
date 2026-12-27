const failures = new Map<string, number[]>();

/** Clave de bloqueo: correo normalizado e IP de la conexión, no una cabecera que el cliente elija. */
export function loginAttemptKey(email: string, ip: string | undefined): string {
  return `${email.trim().toLowerCase()}|${ip && ip.length > 0 ? ip : 'desconocida'}`;
}

/** True si ese correo e IP ya agotaron los intentos dentro de la ventana. */
export function tooManyLoginAttempts(key: string, now: number, limit: number, ttlMs: number): boolean {
  const recent = (failures.get(key) ?? []).filter((at) => now - at < ttlMs);
  failures.set(key, recent);
  return recent.length >= limit;
}

/** Anota un intento fallido. */
export function recordLoginFailure(key: string, now: number, ttlMs: number): void {
  const recent = (failures.get(key) ?? []).filter((at) => now - at < ttlMs);
  recent.push(now);
  failures.set(key, recent);
}

/** Olvida los fallos tras un acceso correcto. */
export function clearLoginAttempts(key: string): void {
  failures.delete(key);
}

/** Vacía el registro. Lo usan las pruebas para no arrastrar intentos de otro caso. */
export function clearAllLoginAttempts(): void {
  failures.clear();
}
