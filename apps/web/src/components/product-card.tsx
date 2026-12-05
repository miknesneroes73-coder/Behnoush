import Link from 'next/link';
import { formatPriceLabel } from '@/lib/format';
import type { Product } from '@/lib/types';

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link className="product-card" href={`/productos/${product.slug}`}>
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
  );
}
