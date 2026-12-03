import { calculateTotals, eurosToCents } from './money';

describe('calculateTotals', () => {
  it('multiplica el precio de la base de datos por la cantidad y suma las líneas', () => {
    const result = calculateTotals([
      { unitPriceCents: 650, quantity: 2 },
      { unitPriceCents: 1490, quantity: 1 },
    ]);

    expect(result.lines[0].lineCents).toBe(1300);
    expect(result.lines[1].lineCents).toBe(1490);
    expect(result.subtotalCents).toBe(2790);
    expect(result.totalCents).toBe(2790);
  });

  it('rechaza un carrito vacío o una cantidad fuera de rango', () => {
    expect(() => calculateTotals([])).toThrow('El carrito está vacío');
    expect(() => calculateTotals([{ unitPriceCents: 100, quantity: 0 }])).toThrow(
      'Cantidad no válida',
    );
    expect(() => calculateTotals([{ unitPriceCents: 100, quantity: 21 }])).toThrow(
      'Cantidad no válida',
    );
  });
});

describe('eurosToCents', () => {
  it('acepta coma o punto y no arrastra errores de coma flotante', () => {
    expect(eurosToCents('6,50')).toBe(650);
    expect(eurosToCents('14.9')).toBe(1490);
    expect(eurosToCents('0,10')).toBe(10);
  });

  it('rechaza más de dos decimales', () => {
    expect(() => eurosToCents('1,999')).toThrow();
  });
});
