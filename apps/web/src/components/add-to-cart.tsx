'use client';

import { useState } from 'react';
import { useCart } from '@/components/cart';

export function AddToCart({ slug, stock, priceCents }: { slug: string; stock: number; priceCents: number }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const unpriced = priceCents <= 0;
  const disabled = unpriced || stock < 1;

  return (
    <div className="buy-row">
      <div className="qty" aria-label="Cantidad">
        <button type="button" aria-label="Quitar uno" disabled={disabled} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>
          −
        </button>
        <input
          type="number"
          value={quantity}
          min={1}
          max={Math.max(1, Math.min(20, stock))}
          aria-label="Unidades"
          onChange={(event) => setQuantity(Math.max(1, Math.min(20, stock, Number(event.target.value) || 1)))}
        />
        <button
          type="button"
          aria-label="Añadir uno"
          disabled={disabled}
          onClick={() => setQuantity((value) => Math.min(stock, 20, value + 1))}
        >
          +
        </button>
      </div>
      <button
        className="btn btn-gold"
        type="button"
        disabled={disabled}
        onClick={() => {
          add(slug, quantity);
          setAdded(true);
        }}
      >
        {unpriced ? 'Precio próximamente' : stock < 1 ? 'Agotado' : added ? 'Añadido a la cesta' : 'Añadir a la cesta'}
      </button>
    </div>
  );
}
