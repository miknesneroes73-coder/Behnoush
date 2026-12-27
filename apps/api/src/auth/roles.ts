/** Roles del panel. El cliente de la tienda no usa estos valores: tiene su propia cuenta. */
export const STAFF_ROLES = ['ADMIN', 'STAFF'] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

/** Indica si la cadena es un rol de panel admitido. */
export function isStaffRole(value: string): value is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(value);
}

/**
 * Comprueba si el rol de la sesión está entre los permitidos para la ruta.
 * Sin rol, o con un rol que no está en la lista, la respuesta es no.
 */
export function roleAllowed(role: string | undefined, allowed: readonly string[]): boolean {
  return Boolean(role && allowed.includes(role));
}
