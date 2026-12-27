'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/components/cart';
import { QuantityStepper } from '@/components/quantity-stepper';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import type { QuoteItem, ShopContent } from '@/lib/types';

type Quote = { items: QuoteItem[]; subtotalCents: number; totalCents: number; warnings: string[] };

/** Cesta y presupuesto calculado por el servidor. */
export default function CartPage() {
  const { items, ready, adjust, setQuantity, remove } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [content, setContent] = useState<ShopContent | null>(null);
  const [error, setError] = useState('');
  const quoteRequest = useRef(0);

  useEffect(() => {
    browserApi<ShopContent>('/api/content?locale=es').then(setContent).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (items.length === 0) {
      quoteRequest.current += 1;
      setQuote({ items: [], subtotalCents: 0, totalCents: 0, warnings: [] });
      setError('');
      return;
    }
    const request = ++quoteRequest.current;
    browserApi<Quote>('/api/cart/quote', {
      method: 'POST',
      json: { items },
    })
      .then((result) => {
        if (request !== quoteRequest.current) return;
        setQuote(result);
        setError('');
      })
      .catch((reason: Error) => {
        if (request !== quoteRequest.current) return;
        setError(reason.message);
      });
  }, [items, ready]);

  if (!ready) return <section className="wrap page-hero">Cargando…</section>;

  const quoted = new Map((quote?.items ?? []).map((item) => [item.slug, item]));
  const lines = items.map((item) => {
    const priced = quoted.get(item.slug);
    const unitPriceCents = priced?.unitPriceCents ?? 0;
    const known = Boolean(priced);
    const blocked = quote !== null && !known;
    const max = blocked ? item.quantity : Math.min(20, priced?.stock ?? 20);
    return {
      slug: item.slug,
      name: priced?.name ?? item.slug,
      imagePath: priced?.imagePath ?? '',
      unitPriceCents,
      quantity: item.quantity,
      lineCents: unitPriceCents * item.quantity,
      max,
      known,
      blocked,
    };
  });
  const pricesReady = quote !== null;
  const subtotalCents = lines.reduce((sum, line) => sum + (line.known ? line.lineCents : 0), 0);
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
        {items.length === 0 ? (
          <div className="box">
            <p>La cesta está vacía.</p>
            <Link className="btn btn-gold" href="/productos">
              Ver los chocolates
            </Link>
          </div>
        ) : (
          <div className="cart-list">
            {error ? <div className="alert">{error}</div> : null}
            {quote?.warnings.map((warning) => (
              <div key={warning} className="alert">
                {warning}
              </div>
            ))}
            {lines.map((item) => (
              <article className="cart-item" key={item.slug}>
                {item.imagePath ? <img src={item.imagePath} alt="" /> : <div />}
                <div>
                  <h3>{item.name}</h3>
                  <p className="muted" style={{ margin: '0 0 0.5rem' }}>
                    {item.known ? formatEuro(item.unitPriceCents) : '…'}
                  </p>
                  <QuantityStepper
                    label={`Cantidad de ${item.name}`}
                    value={item.quantity}
                    disabled={item.blocked && item.quantity < 1}
                    plusDisabled={item.blocked || item.quantity >= item.max}
                    onDelta={(delta) => adjust(item.slug, delta, item.max)}
                    onValue={(next) => setQuantity(item.slug, Math.min(item.max, next))}
                  />
                  <p>
                    <button className="link-btn" type="button" onClick={() => remove(item.slug)}>
                      Quitar
                    </button>
                  </p>
                </div>
                <div className="line-price">{item.known ? formatEuro(item.lineCents) : '…'}</div>
              </article>
            ))}
          </div>
        )}
        <aside className="summary">
          <h2>Resumen</h2>
          <div className="row">
            <span>Subtotal</span>
            <span>{pricesReady ? formatEuro(subtotalCents) : '…'}</span>
          </div>
          <div className="row">
            <span>{content?.shipping_label || 'Envío'}</span>
            <span>{formatEuro(shippingCents)}</span>
          </div>
          <div className="row total">
            <span>Total</span>
            <span>{pricesReady ? formatEuro(subtotalCents + shippingCents) : '…'}</span>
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
