import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AddToCart } from '@/components/add-to-cart';
import { ProductCard } from '@/components/product-card';
import { ApiError, serverGet } from '@/lib/api';
import { formatPriceLabel } from '@/lib/format';
import type { Product } from '@/lib/types';

/** Ficha de un producto. */
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let product: Product;
  let related: Product[] = [];
  try {
    const [found, all] = await Promise.all([
      serverGet<Product>(`/api/products/${slug}?locale=es`),
      serverGet<Product[]>('/api/products?locale=es'),
    ]);
    product = found;
    related = all.filter((item) => item.slug !== product.slug).slice(0, 4);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  return (
    <>
      <section className="wrap detail">
        <div>
          <div className="gallery-main">
            {product.imagePath ? <img src={product.imagePath} alt={product.name} /> : null}
          </div>
        </div>
        <div className="detail-info">
          <p className="cat">
            {product.category.name}
            {product.weightGrams ? ` · ${product.weightGrams} g` : ''}
          </p>
          <h1>{product.name}</h1>
          <div className="detail-price">
            {formatPriceLabel(product.priceCents)} {product.isExample ? <small>precio de ejemplo</small> : null}
          </div>
          <p>{product.description}</p>
          <dl className="facts">
            {product.ingredients ? (
              <>
                <dt>Ingredientes {product.isExample ? '(ejemplo)' : ''}</dt>
                <dd>{product.ingredients}</dd>
              </>
            ) : null}
            {product.allergens ? (
              <>
                <dt>Alérgenos</dt>
                <dd>{product.allergens}</dd>
              </>
            ) : null}
            {product.story ? (
              <>
                <dt>Conservación</dt>
                <dd>{product.story}</dd>
              </>
            ) : null}
          </dl>
          <AddToCart slug={product.slug} stock={product.stock} priceCents={product.priceCents} />
          <p className="muted" style={{ marginTop: '1rem', fontSize: '0.88rem' }}>
            Envío a Canarias y a la Península, o recogida en tienda. Los plazos se confirman al pagar.
          </p>
        </div>
      </section>
      {related.length > 0 ? (
        <section className="related">
          <div className="wrap">
            <div className="section-head">
              <h2>También te puede gustar</h2>
              <Link className="btn btn-ghost" href="/productos">
                Ver el catálogo
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
