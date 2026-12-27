'use client';

import Link from 'next/link';
import { quantityOf, useCart } from '@/components/cart';
import { QuantityStepper } from '@/components/quantity-stepper';
import { formatPriceLabel } from '@/lib/format';
import type { Product } from '@/lib/types';

/** Tarjeta de catálogo con precio, stock y alta rápida en la cesta. */
export function ProductCard({ product }: { product: Product }) {
  const { items, adjust, setQuantity } = useCart();
  const quantity = quantityOf(items, product.slug);
  const unpriced = product.priceCents <= 0;
  const disabled = unpriced || product.stock < 1;
  const max = Math.min(20, Math.max(0, product.stock));

  return (
    <article className="product-card">
      <Link href={`/productos/${product.slug}`}>
        <div className="thumb">
          {product.imagePath ? <img src={product.imagePath} alt={product.name} /> : null}
        </div>
        <div className="body">
          <span className="cat">{product.category.name}</span>
          <h3>{product.name}</h3>
          <div className="price">
            {formatPriceLabel(product.priceCents)} {product.isExample ? <small>ejemplo</small> : null}
          </div>
        </div>
      </Link>
      <div className="card-qty">
        {unpriced ? (
          <p className="unavailable-note">Compra individual no disponible en línea</p>
        ) : (
          <QuantityStepper
            label={`Cantidad de ${product.name}`}
            value={quantity}
            disabled={disabled}
            plusDisabled={quantity >= max}
            onDelta={(delta) => adjust(product.slug, delta, max)}
            onValue={(next) => setQuantity(product.slug, Math.min(max, next))}
          />
        )}
      </div>
    </article>
  );
}
