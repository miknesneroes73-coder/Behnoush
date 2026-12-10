/** Convierte un nombre visible en un slug ASCII, en minúsculas y sin acentos. */
export function slugify(input: string): string {
  const slug = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || 'producto';
}

/** Elige la traducción del locale pedido, luego español, luego la primera disponible. */
export function pickLocale<T extends { locale: string }>(rows: T[], locale: string): T | undefined {
  return rows.find((row) => row.locale === locale) ?? rows.find((row) => row.locale === 'es') ?? rows[0];
}
