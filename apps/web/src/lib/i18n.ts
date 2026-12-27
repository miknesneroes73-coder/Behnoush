import es from '@/messages/es.json';

type Catalog = typeof es;

const catalogs: Record<string, Catalog> = { es };

/** Texto de interfaz. Si falta la clave, devuelve la propia ruta. */
export function t(path: string, vars?: Record<string, string | number>, locale = 'es'): string {
  const catalog = catalogs[locale] ?? catalogs.es;
  const value = path.split('.').reduce<unknown>((node, key) => {
    if (node && typeof node === 'object' && key in node) return (node as Record<string, unknown>)[key];
    return undefined;
  }, catalog);
  let text = typeof value === 'string' ? value : path;
  if (vars) {
    for (const [key, replacement] of Object.entries(vars)) {
      text = text.replaceAll(`{${key}}`, String(replacement));
    }
  }
  return text;
}
