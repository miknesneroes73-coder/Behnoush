'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { centsToEuroInput, eurosToCents } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { Category, Product } from '@/lib/types';

const empty = {
  name: '',
  description: '',
  story: '',
  ingredients: '',
  allergens: '',
  price: '6,50',
  stock: '10',
  categoryId: '',
  weightGrams: '',
  cocoaPercent: '',
  active: true,
  featured: false,
  isExample: true,
  draft: false,
  imagePath: '',
};

/** Formulario de alta o edición de producto, con precio en euros. */
export function ProductEditor({ id }: { id?: string }) {
  const { csrfToken } = useAdmin();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    browserApi<Category[]>('/api/admin/categories')
      .then((rows) => {
        setCategories(rows);
        if (!id && rows[0]) setForm((current) => ({ ...current, categoryId: rows[0].id }));
      })
      .catch((reason: Error) => setError(reason.message));
    if (!id) return;
    browserApi<Product>(`/api/admin/products/${id}`)
      .then((product) => {
        setForm({
          name: product.name,
          description: product.description,
          story: product.story,
          ingredients: product.ingredients,
          allergens: product.allergens,
          price: centsToEuroInput(product.priceCents),
          stock: String(product.stock),
          categoryId: product.categoryId || product.category.id,
          weightGrams: product.weightGrams ? String(product.weightGrams) : '',
          cocoaPercent: product.cocoaPercent ? String(product.cocoaPercent) : '',
          active: product.active !== false,
          featured: product.featured,
          isExample: product.isExample,
          draft: Boolean(product.draft),
          imagePath: product.imagePath,
        });
      })
      .catch((reason: Error) => setError(reason.message));
  }, [id]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    setOk('');
    try {
      const payload = {
        name: form.name,
        description: form.description,
        story: form.story,
        ingredients: form.ingredients,
        allergens: form.allergens,
        priceCents: eurosToCents(form.price),
        stock: Number(form.stock),
        categoryId: form.categoryId,
        weightGrams: form.weightGrams ? Number(form.weightGrams) : undefined,
        cocoaPercent: form.cocoaPercent ? Number(form.cocoaPercent) : undefined,
        active: form.active,
        featured: form.featured,
        isExample: form.isExample,
        draft: form.draft,
        imageUrl: form.imagePath.startsWith('http') || form.imagePath.startsWith('/uploads/') ? form.imagePath : undefined,
      };
      const product = await browserApi<Product>(id ? `/api/admin/products/${id}` : '/api/admin/products', {
        method: id ? 'PATCH' : 'POST',
        csrf: csrfToken,
        json: payload,
      });
      setOk(t('admin.saved'));
      if (!id) router.push(`/admin/productos/${product.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('states.error'));
    } finally {
      setPending(false);
    }
  }

  async function upload(file: File) {
    if (!id) return;
    const body = new FormData();
    body.set('file', file);
    const result = await browserApi<{ path: string }>(`/api/admin/products/${id}/image`, {
      method: 'POST',
      csrf: csrfToken,
      body,
    });
    setForm((current) => ({ ...current, imagePath: result.path }));
  }

  return (
    <form className="admin-grid" onSubmit={save}>
      <div className="panel card">
        <h1 className="display" style={{ fontSize: '2.2rem' }}>
          {id ? form.name || t('admin.products') : t('admin.newProduct')}
        </h1>
        {error ? <div className="error-box">{error}</div> : null}
        {ok ? <div className="ok-box">{ok}</div> : null}
        <label className="field">
          <span>{t('checkout.name')}</span>
          <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </label>
        <label className="field">
          <span>Descripción</span>
          <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required />
        </label>
        <label className="field">
          <span>{t('product.story')}</span>
          <textarea value={form.story} onChange={(event) => setForm({ ...form, story: event.target.value })} />
        </label>
        <label className="field">
          <span>{t('product.ingredients')}</span>
          <textarea value={form.ingredients} onChange={(event) => setForm({ ...form, ingredients: event.target.value })} />
        </label>
        <label className="field">
          <span>{t('product.allergens')}</span>
          <input value={form.allergens} onChange={(event) => setForm({ ...form, allergens: event.target.value })} />
        </label>
      </div>
      <div className="panel card">
        {form.imagePath ? <img src={form.imagePath} alt="" style={{ borderRadius: 12, marginBottom: 12 }} /> : null}
        <label className="field">
          <span>{t('admin.price')}</span>
          <input required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
          <small className="muted">0 deja el producto visible con «Precio próximamente» y sin botón de compra.</small>
        </label>
        <label className="field">
          <span>{t('admin.stock')}</span>
          <input required type="number" min={0} value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} />
        </label>
        <label className="field">
          <span>{t('admin.category')}</span>
          <select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <div className="two-col">
          <label className="field">
            <span>g</span>
            <input value={form.weightGrams} onChange={(event) => setForm({ ...form, weightGrams: event.target.value })} />
          </label>
          <label className="field">
            <span>% cacao</span>
            <input value={form.cocoaPercent} onChange={(event) => setForm({ ...form, cocoaPercent: event.target.value })} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
          {t('admin.active')}
        </label>
        <label className="check">
          <input type="checkbox" checked={form.featured} onChange={(event) => setForm({ ...form, featured: event.target.checked })} />
          {t('admin.featured')}
        </label>
        <label className="check">
          <input type="checkbox" checked={form.isExample} onChange={(event) => setForm({ ...form, isExample: event.target.checked })} />
          {t('admin.example')}
        </label>
        <label className="check">
          <input type="checkbox" checked={form.draft} onChange={(event) => setForm({ ...form, draft: event.target.checked })} />
          {t('admin.draft')} (solo en administración)
        </label>
        <label className="field">
          <span>URL de la imagen</span>
          <input value={form.imagePath} onChange={(event) => setForm({ ...form, imagePath: event.target.value })} placeholder="https://… o /uploads/…" />
        </label>
        {id ? (
          <label className="field">
            <span>{t('admin.image')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file).catch((reason: Error) => setError(reason.message));
              }}
            />
          </label>
        ) : (
          <p>{t('admin.upload')}</p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? t('admin.saving') : t('admin.save')}
        </Button>
      </div>
    </form>
  );
}
