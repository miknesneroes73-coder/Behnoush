/**
 * Cuentas ficticias para la demostración y las pruebas.
 * Las contraseñas están en el repositorio a propósito: no sirven fuera de un entorno de ejemplo.
 * En producción no se crean salvo que `SEED_DEMO_USERS=true`.
 */
export const demoStaff = [
  { email: 'admin.taller@example.com', password: 'Taller-Admin-8246', role: 'ADMIN' as const, name: 'Admin Taller' },
  { email: 'admin.mostrador@example.com', password: 'Mostrador-Admin-8246', role: 'ADMIN' as const, name: 'Admin Mostrador' },
  { email: 'staff.taller@example.com', password: 'Taller-Staff-8246', role: 'STAFF' as const, name: 'Staff Taller' },
  { email: 'staff.mostrador@example.com', password: 'Mostrador-Staff-8246', role: 'STAFF' as const, name: 'Staff Mostrador' },
];

export const demoCustomers = [
  { email: 'ana.cliente@example.com', password: 'Ana-Cliente-8246', name: 'Ana Cliente' },
  { email: 'luis.cliente@example.com', password: 'Luis-Cliente-8246', name: 'Luis Cliente' },
];

export function demoAccountsEnabled(): boolean {
  if (process.env.SEED_DEMO_USERS === 'true') return true;
  if (process.env.SEED_DEMO_USERS === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}
