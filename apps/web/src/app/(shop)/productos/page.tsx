import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { getContent, serverGet } from '@/lib/api';
import type { Category, Product } from '@/lib/types';

export const metadata = { title: 'Productos' };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  const query = categoria ? `&category=${encodeURIComponent(categoria)}` : '';
  const [content, products, categories] = await Promise.all([
    getContent(),
    serverGet<Product[]>(`/api/products?locale=es${query}`),
    serverGet<Category[]>('/api/categories?locale=es'),
  ]);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">{content.catalog_kicker}</p>
          <h1>{content.catalog_title}</h1>
          <p>{content.catalog_intro}</p>
        </div>
      </section>
      <section style={{ paddingBottom: '4.5rem' }}>
        <div className="wrap">
          <div className="filters" role="toolbar" aria-label="Filtrar por categoría">
            <Link className={!categoria ? 'filter-btn is-on' : 'filter-btn'} href="/productos">
              Todos
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                className={categoria === category.slug ? 'filter-btn is-on' : 'filter-btn'}
                href={`/productos?categoria=${category.slug}`}
              >
                {category.name}
              </Link>
            ))}
          </div>
          {products.length === 0 ? (
            <p>No hay chocolates en esta categoría.</p>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
