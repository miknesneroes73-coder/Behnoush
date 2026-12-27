'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { formatPriceLabel } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { Category, Product } from '@/lib/types';

/** Listado de productos del panel. */
export default function AdminProductsPage() {
  const { csrfToken } = useAdmin();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [nextProducts, nextCategories] = await Promise.all([
      browserApi<Product[]>('/api/admin/products'),
      browserApi<Category[]>('/api/admin/categories'),
    ]);
    setProducts(nextProducts);
    setCategories(nextCategories);
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  async function remove(id: string) {
    if (!confirm(t('admin.delete'))) return;
    await browserApi(`/api/admin/products/${id}`, { method: 'DELETE', csrf: csrfToken });
    await load();
  }

  async function addCategory(event: React.FormEvent) {
    event.preventDefault();
    await browserApi('/api/admin/categories', { method: 'POST', csrf: csrfToken, json: { name } });
    setName('');
    await load();
  }

  return (
    <section>
      <div className="section-head">
        <h1 className="display" style={{ fontSize: '2.4rem' }}>
          {t('admin.products')}
        </h1>
        <Button asChild>
          <Link href="/admin/productos/nuevo">{t('admin.newProduct')}</Link>
        </Button>
      </div>
      {error ? <div className="error-box">{error}</div> : null}
      <table className="table">
        <thead>
          <tr>
            <th>{t('admin.products')}</th>
            <th>{t('admin.price')}</th>
            <th>{t('admin.stock')}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>
                <strong>{product.name}</strong>
                <div>
                  {product.category.name}
                  {product.isExample ? ` · ${t('admin.example')}` : ''}
                  {product.draft ? ` · ${t('admin.draft')}` : ''}
                  {product.active === false ? ' · oculto' : ''}
                </div>
              </td>
              <td>{formatPriceLabel(product.priceCents)}</td>
              <td>{product.stock}</td>
              <td>
                <Link href={`/admin/productos/${product.id}`}>Editar</Link>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => void remove(product.id)}>
                  {t('admin.delete')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form onSubmit={addCategory} className="panel card" style={{ marginTop: '1.2rem' }}>
        <h2>{t('admin.newCategory')}</h2>
        <div className="filters">
          {categories.map((category) => (
            <span key={category.id} className="chip">
              {category.name}
            </span>
          ))}
        </div>
        <label className="field">
          <span>{t('admin.category')}</span>
          <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
        </label>
        <Button type="submit">{t('admin.save')}</Button>
      </form>
    </section>
  );
}
