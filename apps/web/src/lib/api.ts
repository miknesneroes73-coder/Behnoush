import type { ShopContent } from './types';

/** Error de la API con el código HTTP de la respuesta. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Lee una variable de entorno no vacía. */
function readEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

/** Origen interno de la API para las peticiones del servidor Next.js. */
export function apiOrigin(): string {
  const configured = readEnv('API_INTERNAL_URL');
  if (configured) return configured.replace(/\/$/, '');
  const port = readEnv('PORT') || '4318';
  return `http://127.0.0.1:${port}`;
}

/** GET sin caché desde el servidor de Next.js. */
export async function serverGet<T>(path: string): Promise<T> {
  const response = await fetch(`${apiOrigin()}${path}`, { cache: 'no-store' });
  if (!response.ok) {
    throw new ApiError('No se pudo cargar la tienda', response.status);
  }
  return response.json() as Promise<T>;
}

/** Textos públicos de la tienda en español. */
export async function getContent(): Promise<ShopContent> {
  return serverGet<ShopContent>('/api/content?locale=es');
}

/** Llamada del navegador a la API, con cookie y CSRF opcionales. */
export async function browserApi<T>(
  path: string,
  init?: RequestInit & { json?: unknown; csrf?: string },
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.json !== undefined) headers.set('Content-Type', 'application/json');
  if (init?.csrf) headers.set('x-csrf-token', init.csrf);
  const response = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = (await response.json().catch(() => ({}))) as { message?: string | string[] };
  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(' ')
      : data.message || 'No se pudo completar la acción';
    throw new ApiError(message, response.status);
  }
  return data as T;
}
