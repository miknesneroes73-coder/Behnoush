import { CategoryMenu } from '@/components/category-menu';
import { ProductCard } from '@/components/product-card';
import { getContent, serverGet } from '@/lib/api';
import type { Category, Product } from '@/lib/types';

export const metadata = { title: 'Productos' };

/** Catálogo, filtrable por categoría. */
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
          <CategoryMenu categories={categories} current={categoria} />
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
