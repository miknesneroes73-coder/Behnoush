import { createCipheriv, createHmac, timingSafeEqual } from 'node:crypto';

/** Clave 3DES de Redsys, de 16 o 24 bytes. */
function tripleDesKey(secretBase64: string): Buffer {
  const key = Buffer.from(secretBase64, 'base64');
  if (key.length === 24) return key;
  if (key.length === 16) return Buffer.concat([key, key.subarray(0, 8)]);
  throw new Error('La clave de Redsys no tiene el tamaño esperado');
}

/** Diversifica la clave del comercio con el número de pedido. */
function diversifyKey(order: string, secretBase64: string): Buffer {
  const key = tripleDesKey(secretBase64);
  const iv = Buffer.alloc(8, 0);
  const cipher = createCipheriv('des-ede3-cbc', key, iv);
  cipher.setAutoPadding(false);
  const message = Buffer.from(order, 'utf8');
  const padLength = (8 - (message.length % 8)) % 8;
  const padded = padLength === 0 ? message : Buffer.concat([message, Buffer.alloc(padLength, 0)]);
  return Buffer.concat([cipher.update(padded), cipher.final()]);
}

/** Firma HMAC-SHA256 de los parámetros del comercio. */
export function signRedsys(merchantParametersBase64: string, order: string, secretBase64: string): string {
  const key = diversifyKey(order, secretBase64);
  return createHmac('sha256', key).update(merchantParametersBase64).digest('base64');
}

/** Pasa Base64 URL-safe a Base64 estándar y completa el relleno. */
export function normalizeBase64(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const missing = padded.length % 4 === 0 ? 0 : 4 - (padded.length % 4);
  return padded + '='.repeat(missing);
}

/** Compara firmas en tiempo constante. */
export function redsysSignaturesMatch(expected: string, received: string): boolean {
  const left = Buffer.from(normalizeBase64(expected));
  const right = Buffer.from(normalizeBase64(received));
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Decodifica `Ds_MerchantParameters` a un mapa de cadenas. */
export function decodeMerchantParameters(merchantParametersBase64: string): Record<string, string> {
  const json = Buffer.from(normalizeBase64(merchantParametersBase64), 'base64').toString('utf8');
  const parsed = JSON.parse(json) as Record<string, unknown>;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'string' || typeof value === 'number') result[key] = String(value);
  }
  return result;
}

/** Número de pedido dentro de los parámetros de Redsys. */
export function redsysOrderFromParams(params: Record<string, string>): string {
  return params.Ds_Order || params.DS_ORDER || params.Ds_Merchant_Order || '';
}

/** Un código de respuesta entre 0 y 99 indica cobro aceptado. */
export function redsysIsPaid(responseCode: string | undefined): boolean {
  if (!responseCode || !/^-?\d+$/.test(responseCode)) return false;
  const code = Number(responseCode);
  return code >= 0 && code <= 99;
}

/** URL de pago de Redsys según `REDSYS_ENV`. */
export function redsysEndpoint(): string {
  return process.env.REDSYS_ENV === 'live'
    ? 'https://sis.redsys.es/sis/realizarPago'
    : 'https://sis-t.redsys.es:25443/sis/realizarPago';
}
