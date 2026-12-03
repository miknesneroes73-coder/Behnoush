'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/cart';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import type { QuoteItem, ShopContent } from '@/lib/types';

export default function CartPage() {
  const { items, ready, setQuantity, remove } = useCart();
  const [quote, setQuote] = useState<{ items: QuoteItem[]; subtotalCents: number; totalCents: number; warnings: string[] } | null>(null);
  const [content, setContent] = useState<ShopContent | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    browserApi<ShopContent>('/api/content?locale=es').then(setContent).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (items.length === 0) {
      setQuote({ items: [], subtotalCents: 0, totalCents: 0, warnings: [] });
      return;
    }
    browserApi<{ items: QuoteItem[]; subtotalCents: number; totalCents: number; warnings: string[] }>('/api/cart/quote', {
      method: 'POST',
      json: { items },
    })
      .then((result) => {
        setQuote(result);
        setError('');
      })
      .catch((reason: Error) => setError(reason.message));
  }, [items, ready]);

  if (!ready || !quote) return <section className="wrap page-hero">Cargando…</section>;
  const shipping = Number(content?.shipping_cents || 0);
  const shippingCents = Number.isFinite(shipping) ? shipping : 0;

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Pedido</p>
          <h1>Tu cesta</h1>
          <p>Las cantidades y los precios salen de la tienda. El envío o la recogida se eligen en el siguiente paso.</p>
        </div>
      </section>
      <section className="wrap layout-2">
        {quote.items.length === 0 ? (
          <div className="box">
            <p>La cesta está vacía.</p>
            <Link className="btn btn-gold" href="/productos">
              Ver los chocolates
            </Link>
          </div>
        ) : (
          <div className="cart-list">
            {error ? <div className="alert">{error}</div> : null}
            {quote.warnings.map((warning) => (
              <div key={warning} className="alert">
                {warning}
              </div>
            ))}
            {quote.items.map((item) => (
              <article className="cart-item" key={item.slug}>
                {item.imagePath ? <img src={item.imagePath} alt="" /> : <div />}
                <div>
                  <h3>{item.name}</h3>
                  <p className="muted" style={{ margin: '0 0 0.5rem' }}>
                    {formatEuro(item.unitPriceCents)}
                  </p>
                  <div className="qty">
                    <button type="button" aria-label="Quitar uno" onClick={() => setQuantity(item.slug, item.quantity - 1)}>
                      −
                    </button>
                    <input type="number" value={item.quantity} readOnly aria-label="Unidades" />
                    <button type="button" aria-label="Añadir uno" onClick={() => setQuantity(item.slug, item.quantity + 1)}>
                      +
                    </button>
                  </div>
                  <p>
                    <button className="link-btn" type="button" onClick={() => remove(item.slug)}>
                      Quitar
                    </button>
                  </p>
                </div>
                <div className="line-price">{formatEuro(item.lineCents)}</div>
              </article>
            ))}
          </div>
        )}
        <aside className="summary">
          <h2>Resumen</h2>
          <div className="row">
            <span>Subtotal</span>
            <span>{formatEuro(quote.subtotalCents || quote.totalCents)}</span>
          </div>
          <div className="row">
            <span>{content?.shipping_label || 'Envío'}</span>
            <span>{formatEuro(shippingCents)}</span>
          </div>
          <div className="row total">
            <span>Total</span>
            <span>{formatEuro((quote.subtotalCents || quote.totalCents) + shippingCents)}</span>
          </div>
          <p className="note">{content?.shipping_note}</p>
          <Link className="btn btn-gold btn-block" href="/pago">
            Ir a pagar
          </Link>
          <Link className="btn btn-ghost btn-block" href="/productos" style={{ marginTop: '0.6rem' }}>
            Seguir comprando
          </Link>
        </aside>
      </section>
    </>
  );
}
