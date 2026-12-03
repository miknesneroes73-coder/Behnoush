export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'cancelled', 'refunded'] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const ALLOWED: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['paid', 'failed', 'cancelled'],
  paid: ['refunded'],
  failed: ['pending', 'paid', 'cancelled'],
  cancelled: [],
  refunded: [],
};

export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

export function canTransitionPayment(from: string, to: string): boolean {
  if (!isPaymentStatus(from) || !isPaymentStatus(to)) return false;
  if (from === to) return true;
  return ALLOWED[from].includes(to);
}

export function assertPaymentTransition(from: string, to: PaymentStatus): void {
  if (!canTransitionPayment(from, to)) {
    throw new Error(`No se puede pasar el pago de «${from}» a «${to}»`);
  }
}

export function releasesStock(from: string, to: PaymentStatus): boolean {
  return (to === 'failed' || to === 'cancelled' || to === 'refunded') && from !== to;
}

export function reholdsStock(from: string, to: PaymentStatus): boolean {
  return to === 'paid' && (from === 'failed' || from === 'cancelled');
}
