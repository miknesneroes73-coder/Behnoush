'use client';

import { quantityOf, useCart } from '@/components/cart';
import { QuantityStepper } from '@/components/quantity-stepper';

/** Selector de cantidad y alta en la cesta. Un producto sin precio no se puede añadir. */
export function AddToCart({ slug, stock, priceCents }: { slug: string; stock: number; priceCents: number }) {
  const { items, adjust, setQuantity } = useCart();
  const quantity = quantityOf(items, slug);
  const unpriced = priceCents <= 0;
  const disabled = unpriced || stock < 1;
  const max = Math.min(20, Math.max(0, stock));

  return (
    <div className="buy-row">
      {unpriced ? null : (
        <QuantityStepper
          label="Cantidad"
          value={quantity}
          disabled={disabled}
          plusDisabled={quantity >= max}
          onDelta={(delta) => adjust(slug, delta, max)}
          onValue={(next) => setQuantity(slug, Math.min(max, next))}
        />
      )}
      <button
        className="btn btn-gold"
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled || quantity > 0) return;
          adjust(slug, 1, max);
        }}
      >
        {unpriced ? 'Precio próximamente' : stock < 1 ? 'Agotado' : quantity > 0 ? 'Añadido a la cesta' : 'Añadir a la cesta'}
      </button>
    </div>
  );
}
