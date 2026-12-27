/** Estados de pago y qué transiciones liberan o vuelven a reservar stock. */

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'cancelled', 'refunded'] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const ALLOWED: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['paid', 'failed', 'cancelled'],
  paid: ['refunded'],
  failed: ['pending', 'paid', 'cancelled'],
  cancelled: [],
  refunded: [],
};

/** Indica si la cadena es uno de los estados persistidos. */
export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

/** Permite permanecer en el mismo estado o pasar solo a un estado declarado en `ALLOWED`. */
export function canTransitionPayment(from: string, to: string): boolean {
  if (!isPaymentStatus(from) || !isPaymentStatus(to)) return false;
  if (from === to) return true;
  return ALLOWED[from].includes(to);
}

/** Lanza un error en español si la transición no está permitida. */
export function assertPaymentTransition(from: string, to: PaymentStatus): void {
  if (!canTransitionPayment(from, to)) {
    throw new Error(`No se puede pasar el pago de «${from}» a «${to}»`);
  }
}

/** Un fallo, una cancelación o un reembolso devuelven las unidades reservadas. */
export function releasesStock(from: string, to: PaymentStatus): boolean {
  return (to === 'failed' || to === 'cancelled' || to === 'refunded') && from !== to;
}

/** Cobrar un pago que estaba fallido o cancelado vuelve a descontar stock. */
export function reholdsStock(from: string, to: PaymentStatus): boolean {
  return to === 'paid' && (from === 'failed' || from === 'cancelled');
}
