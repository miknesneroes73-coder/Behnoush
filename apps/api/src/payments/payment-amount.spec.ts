import { assertChargedAmount } from './payment-amount';

describe('assertChargedAmount', () => {
  it('acepta el mismo importe y la moneda esperada', () => {
    expect(() => assertChargedAmount(850, 850, '978', '978')).not.toThrow();
    expect(() => assertChargedAmount(850, 850, 'eur', 'EUR')).not.toThrow();
  });

  it('rechaza un importe o una moneda distintos', () => {
    expect(() => assertChargedAmount(1, 168000, '978', '978')).toThrow('importe');
    expect(() => assertChargedAmount(850, 850, '840', '978')).toThrow('moneda');
  });
});
