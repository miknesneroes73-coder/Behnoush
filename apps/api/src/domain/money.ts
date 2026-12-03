export type PricedItem = {
  unitPriceCents: number;
  quantity: number;
};

export type TotalLine = PricedItem & {
  lineCents: number;
};

export type CartTotals = {
  lines: TotalLine[];
  subtotalCents: number;
  totalCents: number;
};

export function calculateTotals(items: PricedItem[]): CartTotals {
  if (items.length === 0) {
    throw new Error('El carrito está vacío');
  }

  const lines = items.map((item) => {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      throw new Error('Cantidad no válida');
    }
    if (!Number.isInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new Error('Precio no válido');
    }
    return {
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineCents: item.unitPriceCents * item.quantity,
    };
  });

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineCents, 0);
  return { lines, subtotalCents, totalCents: subtotalCents };
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

export function eurosToCents(input: string): number {
  const normalized = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error('El precio debe tener como máximo dos decimales');
  }
  const [whole, fraction = ''] = normalized.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new Error('Precio no válido');
  }
  return cents;
}
