/** Importe en euros con formato español. */
export function formatEuro(cents: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

/** Precio visible. Un importe vacío o no positivo se muestra como pendiente. */
export function formatPriceLabel(cents: number): string {
  if (!Number.isFinite(cents) || cents <= 0) return 'Precio próximamente';
  return formatEuro(cents);
}

/** Convierte un precio escrito con coma o punto a céntimos. */
export function eurosToCents(input: string): number {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error('El precio debe tener como máximo dos decimales');
  }
  const [whole, fraction = ''] = normalized.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Céntimos como texto editable con coma decimal. */
export function centsToEuroInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}
