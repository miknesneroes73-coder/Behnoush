/** Compara el importe cobrado por la pasarela con el total guardado del pedido. */
export function assertChargedAmount(chargedCents: number, expectedCents: number, currency: string, expectedCurrency: string): void {
  if (!Number.isInteger(chargedCents) || chargedCents !== expectedCents) {
    throw new Error('El importe no coincide con el pedido');
  }
  if (currency.toLowerCase() !== expectedCurrency.toLowerCase()) {
    throw new Error('La moneda no coincide con el pedido');
  }
}
