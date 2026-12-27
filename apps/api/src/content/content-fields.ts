/** Tipo de un texto editable: corto, largo o imagen. */
export type ContentFieldType = 'short' | 'long' | 'image';

/** Metadatos de un texto editable del sitio. */
export type ContentField = {
  key: string;
  type: ContentFieldType;
  label: string;
  group: 'tienda' | 'web' | 'pago';
};

/** Catálogo de textos que el panel puede editar. */
export const CONTENT_FIELDS: ContentField[] = [
  { key: 'shop_name', type: 'short', label: 'Nombre de la tienda', group: 'tienda' },
  { key: 'brand_tag', type: 'short', label: 'Subtítulo de la marca', group: 'tienda' },
  { key: 'contact_street', type: 'short', label: 'Calle y número', group: 'tienda' },
  { key: 'contact_postal', type: 'short', label: 'Código postal', group: 'tienda' },
  { key: 'contact_locality', type: 'short', label: 'Ciudad', group: 'tienda' },
  { key: 'contact_region', type: 'short', label: 'Isla, provincia o país', group: 'tienda' },
  { key: 'contact_phone', type: 'short', label: 'Teléfono', group: 'tienda' },
  { key: 'contact_email', type: 'short', label: 'Correo', group: 'tienda' },
  { key: 'hours_monday', type: 'short', label: 'Horario: lunes', group: 'tienda' },
  { key: 'hours_week', type: 'short', label: 'Horario: martes a sábado', group: 'tienda' },
  { key: 'hours_sunday', type: 'short', label: 'Horario: domingo', group: 'tienda' },
  { key: 'contact_hours', type: 'long', label: 'Horario en una frase', group: 'tienda' },
  { key: 'contact_map_url', type: 'short', label: 'Enlace del mapa', group: 'tienda' },
  { key: 'contact_map_embed', type: 'long', label: 'URL https del mapa embebido', group: 'tienda' },
  { key: 'social_instagram', type: 'short', label: 'Instagram', group: 'tienda' },
  { key: 'social_facebook', type: 'short', label: 'Facebook', group: 'tienda' },
  { key: 'social_whatsapp', type: 'short', label: 'WhatsApp', group: 'tienda' },
  { key: 'iban', type: 'short', label: 'IBAN', group: 'pago' },
  { key: 'iban_holder', type: 'short', label: 'Titular de la cuenta', group: 'pago' },
  { key: 'bank_name', type: 'short', label: 'Banco', group: 'pago' },
  { key: 'transfer_instructions', type: 'long', label: 'Instrucciones de la transferencia', group: 'pago' },
  { key: 'shipping_cents', type: 'short', label: 'Envío en céntimos (0 = gratis)', group: 'pago' },
  { key: 'shipping_label', type: 'short', label: 'Etiqueta del envío', group: 'pago' },
  { key: 'tax_note', type: 'short', label: 'Nota de impuestos', group: 'pago' },
  { key: 'shipping_note', type: 'long', label: 'Nota de entrega', group: 'pago' },
  { key: 'example_banner', type: 'long', label: 'Aviso superior (vacío para ocultarlo)', group: 'web' },
  { key: 'promo_line', type: 'short', label: 'Franja: envío', group: 'web' },
  { key: 'promo_link', type: 'short', label: 'Franja: enlace', group: 'web' },
  { key: 'promo_aside', type: 'short', label: 'Franja: plazo', group: 'web' },
  { key: 'meta_description', type: 'long', label: 'Descripción para buscadores', group: 'web' },
  { key: 'hero_kicker', type: 'short', label: 'Portada: antetítulo', group: 'web' },
  { key: 'hero_title', type: 'short', label: 'Portada: título', group: 'web' },
  { key: 'hero_emphasis', type: 'short', label: 'Portada: frase en cursiva', group: 'web' },
  { key: 'hero_subtitle', type: 'long', label: 'Portada: subtítulo', group: 'web' },
  { key: 'hero_cta', type: 'short', label: 'Portada: botón principal', group: 'web' },
  { key: 'hero_cta_secondary', type: 'short', label: 'Portada: botón secundario', group: 'web' },
  { key: 'hero_image', type: 'image', label: 'Portada: imagen', group: 'web' },
  { key: 'hero_caption_title', type: 'short', label: 'Portada: título de la foto', group: 'web' },
  { key: 'hero_caption', type: 'short', label: 'Portada: pie de la foto', group: 'web' },
  { key: 'story_kicker', type: 'short', label: 'Cocina: antetítulo', group: 'web' },
  { key: 'story_title', type: 'short', label: 'Cocina: título', group: 'web' },
  { key: 'story_body', type: 'long', label: 'Cocina: texto', group: 'web' },
  { key: 'process_1_title', type: 'short', label: 'Paso 1: título', group: 'web' },
  { key: 'process_1_body', type: 'long', label: 'Paso 1: texto', group: 'web' },
  { key: 'process_1_image', type: 'image', label: 'Paso 1: imagen', group: 'web' },
  { key: 'process_2_title', type: 'short', label: 'Paso 2: título', group: 'web' },
  { key: 'process_2_body', type: 'long', label: 'Paso 2: texto', group: 'web' },
  { key: 'process_2_image', type: 'image', label: 'Paso 2: imagen', group: 'web' },
  { key: 'process_3_title', type: 'short', label: 'Paso 3: título', group: 'web' },
  { key: 'process_3_body', type: 'long', label: 'Paso 3: texto', group: 'web' },
  { key: 'process_3_image', type: 'image', label: 'Paso 3: imagen', group: 'web' },
  { key: 'window_title', type: 'short', label: 'Tarjeta de la cocina: título', group: 'web' },
  { key: 'window_body', type: 'long', label: 'Tarjeta de la cocina: texto', group: 'web' },
  { key: 'story_image', type: 'image', label: 'Cocina: imagen grande', group: 'web' },
  { key: 'visit_kicker', type: 'short', label: 'Visita: antetítulo', group: 'web' },
  { key: 'visit_title', type: 'short', label: 'Visita: título', group: 'web' },
  { key: 'visit_body', type: 'long', label: 'Visita: texto', group: 'web' },
  { key: 'catalog_kicker', type: 'short', label: 'Catálogo: antetítulo', group: 'web' },
  { key: 'catalog_title', type: 'short', label: 'Catálogo: título', group: 'web' },
  { key: 'catalog_intro', type: 'long', label: 'Catálogo: introducción', group: 'web' },
  { key: 'contact_kicker', type: 'short', label: 'Contacto: antetítulo', group: 'web' },
  { key: 'contact_title', type: 'short', label: 'Contacto: título', group: 'web' },
  { key: 'contact_intro', type: 'long', label: 'Contacto: introducción', group: 'web' },
  { key: 'footer_blurb', type: 'long', label: 'Texto del pie', group: 'web' },
  { key: 'footer_tag', type: 'short', label: 'Pie: lema', group: 'web' },
  { key: 'legal_note', type: 'short', label: 'Nota legal del pie', group: 'web' },
  { key: 'photo_credit', type: 'short', label: 'Crédito de las fotografías', group: 'web' },
];

/** Claves admitidas al guardar textos. */
export const CONTENT_KEYS = new Set(CONTENT_FIELDS.map((field) => field.key));

/** Idioma por defecto de la tienda. */
export function defaultLocale(): string {
  return process.env.DEFAULT_LOCALE || 'es';
}

/** Acepta solo una URL https para el mapa embebido. */
export function safeMapEmbed(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return '';
    return url.toString();
  } catch {
    return '';
  }
}
