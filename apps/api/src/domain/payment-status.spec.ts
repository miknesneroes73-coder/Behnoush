import {
  assertPaymentTransition,
  canTransitionPayment,
  reholdsStock,
  releasesStock,
} from './payment-status';

describe('transiciones de pago', () => {
  it('permite pendiente → pagado, rechazado o cancelado', () => {
    expect(canTransitionPayment('pending', 'paid')).toBe(true);
    expect(canTransitionPayment('pending', 'failed')).toBe(true);
    expect(canTransitionPayment('pending', 'cancelled')).toBe(true);
    expect(canTransitionPayment('pending', 'refunded')).toBe(false);
  });

  it('la transferencia se queda pendiente hasta que el admin la marca pagada', () => {
    expect(canTransitionPayment('pending', 'paid')).toBe(true);
    expect(canTransitionPayment('paid', 'pending')).toBe(false);
  });

  it('permite reintentar un pago rechazado y reembolsa solo un pedido pagado', () => {
    expect(canTransitionPayment('failed', 'paid')).toBe(true);
    expect(canTransitionPayment('paid', 'refunded')).toBe(true);
    expect(canTransitionPayment('refunded', 'paid')).toBe(false);
    expect(() => assertPaymentTransition('cancelled', 'paid')).toThrow(/No se puede pasar/);
  });

  it('devuelve el stock al fallar y lo vuelve a reservar si después se cobra', () => {
    expect(releasesStock('pending', 'failed')).toBe(true);
    expect(releasesStock('paid', 'refunded')).toBe(true);
    expect(releasesStock('pending', 'paid')).toBe(false);
    expect(reholdsStock('failed', 'paid')).toBe(true);
    expect(reholdsStock('pending', 'paid')).toBe(false);
  });
});
