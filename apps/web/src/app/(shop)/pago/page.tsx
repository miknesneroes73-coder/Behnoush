'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/components/cart';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import type { OrderView, PaymentMethodInfo, PaymentStart, QuoteItem, ShopContent } from '@/lib/types';

type Method = 'bizum' | 'card' | 'transfer';

/** Datos de entrega y elección del método de pago. */
export default function CheckoutPage() {
  const { items, ready, clear } = useCart();
  const router = useRouter();
  const [quote, setQuote] = useState<{ items: QuoteItem[]; subtotalCents: number } | null>(null);
  const [methods, setMethods] = useState<Record<Method, PaymentMethodInfo> | null>(null);
  const [content, setContent] = useState<ShopContent | null>(null);
  const [method, setMethod] = useState<Method>('bizum');
  const [delivery, setDelivery] = useState<'shipping' | 'pickup'>('shipping');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const quoteRequest = useRef(0);
  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    addressLine: '',
    city: '',
    postalCode: '',
    notes: '',
  });

  useEffect(() => {
    browserApi<{ name: string; email: string }>('/api/account/me')
      .then((me) => {
        setForm((current) => ({
          ...current,
          customerName: current.customerName || me.name,
          email: current.email || me.email,
        }));
      })
      .catch(() => undefined);
    browserApi<ShopContent>('/api/content?locale=es').then((next) => {
      setContent(next);
      setForm((current) => ({
        ...current,
        city: current.city || next.contact_locality || '',
        postalCode: current.postalCode || next.contact_postal || '',
      }));
    }).catch(() => undefined);
    browserApi<Record<Method, PaymentMethodInfo>>('/api/payments/methods').then(setMethods).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!methods || methods[method].mode !== 'unavailable') return;
    if (methods.bizum.mode !== 'unavailable') setMethod('bizum');
    else if (methods.card.mode !== 'unavailable') setMethod('card');
    else setMethod('transfer');
  }, [methods, method]);

  useEffect(() => {
    if (!ready || items.length === 0) return;
    const request = ++quoteRequest.current;
    browserApi<{ items: QuoteItem[]; subtotalCents: number }>('/api/cart/quote', { method: 'POST', json: { items } })
      .then((result) => {
        if (request !== quoteRequest.current) return;
        setQuote(result);
      })
      .catch((reason: Error) => {
        if (request !== quoteRequest.current) return;
        setError(reason.message);
      });
  }, [items, ready]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const result = await browserApi<{ order: OrderView; payment: PaymentStart }>('/api/orders', {
        method: 'POST',
        json: {
          ...form,
          addressLine: form.addressLine.trim() || (delivery === 'pickup' ? content?.contact_street || 'Recogida en tienda' : form.addressLine),
          items,
          paymentMethod: method,
          delivery,
        },
      });
      clear();
      if (result.payment.kind === 'redirect' && result.payment.redirectUrl) {
        window.location.href = result.payment.redirectUrl;
        return;
      }
      if (result.payment.kind === 'form' && result.payment.form) {
        sessionStorage.setItem('behonush-redsys', JSON.stringify(result.payment.form));
        router.push('/pago/redsys');
        return;
      }
      if (result.payment.kind === 'mock') {
        router.push(`/pago/simulacion?token=${result.order.publicToken}`);
        return;
      }
      router.push(`/pedido/${result.order.publicToken}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo crear el pedido');
      setPending(false);
    }
  }

  if (!ready) return <section className="wrap page-hero">Cargando…</section>;
  if (items.length === 0) {
    return (
      <section className="wrap page-hero">
        <h1>Datos y pago</h1>
        <p>Añade chocolates antes de pagar.</p>
        <Link className="btn btn-gold" href="/productos">Ver la tienda</Link>
      </section>
    );
  }

  const shipping = delivery === 'shipping' ? Number(content?.shipping_cents || 0) : 0;
  const quoted = new Map((quote?.items ?? []).map((item) => [item.slug, item]));
  const rows = items.map((item) => {
    const priced = quoted.get(item.slug);
    const unitPriceCents = priced?.unitPriceCents ?? 0;
    return {
      slug: item.slug,
      name: priced?.name ?? item.slug,
      quantity: item.quantity,
      lineCents: unitPriceCents * item.quantity,
    };
  });
  const subtotal = quote ? rows.reduce((sum, row) => sum + row.lineCents, 0) : 0;
  const pickupLine = [content?.contact_street, content?.contact_locality].filter(Boolean).join(', ');

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Paso final</p>
          <h1>Datos y pago</h1>
          <p>Elige envío a domicilio o recogida en tienda, y cómo quieres pagar: Bizum, transferencia bancaria o tarjeta.</p>
        </div>
      </section>
      <section className="wrap layout-2">
        <form id="checkout" onSubmit={submit}>
          {error ? <div className="alert">{error}</div> : null}
          <div className="box">
            <h2>Tus datos</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="nombre">Nombre</label>
                <input id="nombre" required value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="email">Correo electrónico</label>
                <input id="email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="tel">Teléfono</label>
                <input id="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </div>
            </div>
          </div>
          <div className="box">
            <h2>Entrega</h2>
            <div className="choice-row">
              <label className={delivery === 'shipping' ? 'choice is-on' : 'choice'}>
                <input type="radio" name="entrega" checked={delivery === 'shipping'} onChange={() => setDelivery('shipping')} />
                <span><strong>Envío a domicilio</strong><span>Islas Canarias o Península</span></span>
              </label>
              <label className={delivery === 'pickup' ? 'choice is-on' : 'choice'}>
                <input type="radio" name="entrega" checked={delivery === 'pickup'} onChange={() => setDelivery('pickup')} />
                <span><strong>Recogida en tienda</strong><span>{pickupLine}</span></span>
              </label>
            </div>
            <div className="form-grid" style={{ marginTop: '1rem' }}>
              <div className="field full">
                <label htmlFor="dir">Dirección</label>
                <input id="dir" required={delivery === 'shipping'} value={form.addressLine} onChange={(event) => setForm({ ...form, addressLine: event.target.value })} placeholder={delivery === 'pickup' ? pickupLine : 'Calle, número, piso'} />
              </div>
              <div className="field">
                <label htmlFor="cp">Código postal</label>
                <input id="cp" required value={form.postalCode} onChange={(event) => setForm({ ...form, postalCode: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="ciudad">Ciudad</label>
                <input id="ciudad" required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
              </div>
            </div>
          </div>
          <div className="box">
            <h2>Forma de pago</h2>
            <div className="pay-methods">
              <PayCard
                title="Bizum"
                active={method === 'bizum'}
                onSelect={() => setMethod('bizum')}
                mock={methods?.bizum.mode === 'mock'}
                disabled={methods?.bizum.mode === 'unavailable'}
              >
                {methods?.bizum.mode === 'unavailable' ? (
                  <div className="alert">Bizum no está disponible porque la pasarela Redsys no está configurada.</div>
                ) : (
                  <>
                    <p>Al confirmar, el cobro de Bizum se hace a través de Redsys. En demostración no se envía ninguna solicitud ni se cobra nada.</p>
                    <div className="field">
                      <label htmlFor="bizum-tel">Teléfono para Bizum</label>
                      <input id="bizum-tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                    </div>
                    {methods?.bizum.mode === 'mock' ? <div className="alert">Modo demostración. No hay claves de Redsys: podrás simular el resultado en el paso siguiente.</div> : null}
                  </>
                )}
              </PayCard>
              <PayCard
                title="Transferencia bancaria"
                active={method === 'transfer'}
                onSelect={() => setMethod('transfer')}
              >
                <p>{content?.transfer_instructions}</p>
                <div className="iban-box">
                  <div className="row"><span>Titular</span><strong>{content?.iban_holder}</strong></div>
                  <div className="row"><span>IBAN</span><code>{content?.iban}</code></div>
                  <div className="row"><span>Banco</span><strong>{content?.bank_name}</strong></div>
                </div>
                <div className="alert">El pedido queda pendiente de pago hasta que la administración marque el ingreso. No hagas una transferencia al IBAN si es un dato de ejemplo.</div>
              </PayCard>
              <PayCard
                title="Tarjeta de crédito o débito"
                active={method === 'card'}
                onSelect={() => setMethod('card')}
                mock={methods?.card.mode === 'mock'}
                disabled={methods?.card.mode === 'unavailable'}
              >
                {methods?.card.mode === 'unavailable' ? (
                  <div className="alert">El pago con tarjeta no está disponible porque no hay una pasarela configurada.</div>
                ) : (
                  <>
                    <p>El pago con tarjeta se hace en la pasarela de Stripe o Redsys. Benush no guarda el número de la tarjeta.</p>
                    <div className="secure-box">
                      <div className="lock">Pago seguro · estos campos no se envían</div>
                      <div className="field"><label>Nombre en la tarjeta</label><input disabled placeholder="Como aparece en la tarjeta" /></div>
                      <div className="field" style={{ marginTop: '0.7rem' }}><label>Número de tarjeta</label><input disabled placeholder="•••• •••• •••• ••••" /></div>
                      <div className="card-row" style={{ marginTop: '0.7rem' }}>
                        <div className="field"><label>Caducidad</label><input disabled placeholder="MM / AA" /></div>
                        <div className="field"><label>CVC</label><input disabled placeholder="123" /></div>
                      </div>
                    </div>
                    <div className="alert">
                      {methods?.card.mode === 'mock'
                        ? 'Modo demostración. No introduzcas una tarjeta real: no se envía ni se cobra.'
                        : 'Al confirmar irás a la pasarela segura.'}
                    </div>
                  </>
                )}
              </PayCard>
            </div>
          </div>
          <button className="btn btn-gold btn-block" type="submit" disabled={pending}>
            {pending ? 'Creando el pedido…' : 'Confirmar pedido'}
          </button>
        </form>
        <aside className="summary">
          <h2>Tu pedido</h2>
          {rows.map((item) => (
            <div className="row" key={item.slug}>
              <span>{item.name} × {item.quantity}</span>
              <span>{formatEuro(item.lineCents)}</span>
            </div>
          ))}
          <div className="row"><span>{delivery === 'pickup' ? 'Recogida' : content?.shipping_label || 'Envío'}</span><span>{formatEuro(shipping)}</span></div>
          <div className="row total"><span>Total</span><span>{formatEuro(subtotal + shipping)}</span></div>
          <p className="note">{content?.tax_note}</p>
        </aside>
      </section>
    </>
  );
}

function PayCard({
  title,
  active,
  onSelect,
  mock,
  disabled,
  children,
}: {
  title: string;
  active: boolean;
  onSelect: () => void;
  mock?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`${active ? 'pay-card is-on' : 'pay-card'}${disabled ? ' is-disabled' : ''}`}>
      <label>
        <input type="radio" name="pago" checked={active} disabled={disabled} onChange={onSelect} />
        <span>
          {title} {mock ? <span className="tag-ejemplo">demostración</span> : null} {disabled ? <span className="tag-ejemplo">no disponible</span> : null}
        </span>
      </label>
      {active && !disabled ? <div className="panel-pay">{children}</div> : null}
    </div>
  );
}
