'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import { t } from '@/lib/i18n';

type Detail = {
  id: string;
  number: string;
  customerName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  notes: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfillment: string;
  provider: string;
  providerMode: string;
  totalCents: number;
  items: Array<{ id: string; name: string; quantity: number; lineCents: number }>;
  events: Array<{ id: string; type: string; provider: string; createdAt: string }>;
};

/** Detalle de un pedido y cambio de estado. */
export default function AdminOrderPage() {
  const params = useParams<{ id: string }>();
  const { csrfToken, role } = useAdmin();
  const [order, setOrder] = useState<Detail | null>(null);
  const [error, setError] = useState('');

  function load() {
    return browserApi<Detail>(`/api/admin/orders/${params.id}`).then(setOrder);
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, [params.id]);

  async function update(body: { paymentStatus?: string; fulfillment?: string }) {
    const next = await browserApi<Detail>(`/api/admin/orders/${params.id}`, {
      method: 'PATCH',
      csrf: csrfToken,
      json: body,
    });
    setOrder(next);
  }

  if (!order) return <p>{error || t('states.loading')}</p>;

  return (
    <section className="admin-grid">
      <div>
        <div className="kicker">{order.number}</div>
        <h1 className="display" style={{ fontSize: '2.4rem' }}>
          {order.customerName}
        </h1>
        {error ? <div className="error-box">{error}</div> : null}
        <p>
          {order.email}
          {order.phone ? ` · ${order.phone}` : ''}
          <br />
          {order.addressLine}, {order.postalCode} {order.city}
        </p>
        {order.notes ? <p>{order.notes}</p> : null}
        <div className="panel card">
          {order.items.map((item) => (
            <div className="line" key={item.id}>
              <div />
              <div>
                {item.name} × {item.quantity}
              </div>
              <strong>{formatEuro(item.lineCents)}</strong>
            </div>
          ))}
          <p className="display" style={{ fontSize: '2rem' }}>
            {formatEuro(order.totalCents)}
          </p>
        </div>
      </div>
      <aside className="panel card">
        <p>
          {t('admin.payment')}: <strong>{order.paymentStatus}</strong>
        </p>
        <p>
          {order.paymentMethod} · {order.provider} · {order.providerMode}
        </p>
        {role === 'ADMIN' ? (
          <>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {order.paymentStatus === 'pending' ? (
                <Button type="button" onClick={() => update({ paymentStatus: 'paid' }).catch((reason: Error) => setError(reason.message))}>
                  Marcar pagado
                </Button>
              ) : null}
              <Button type="button" variant="ghost" onClick={() => update({ fulfillment: 'shipped' }).catch((reason: Error) => setError(reason.message))}>
                Marcar enviado
              </Button>
              <Button type="button" variant="danger" onClick={() => update({ paymentStatus: 'cancelled', fulfillment: 'cancelled' }).catch((reason: Error) => setError(reason.message))}>
                Cancelar
              </Button>
            </div>
            <label className="field">
              <span>{t('admin.fulfillment')}</span>
              <select
                value={order.fulfillment}
                onChange={(event) => update({ fulfillment: event.target.value }).catch((reason: Error) => setError(reason.message))}
              >
                {['pending', 'preparing', 'shipped', 'completed', 'cancelled'].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <p>El personal puede consultar el pedido. Cobrarlo o cambiar el envío corresponde a ADMIN.</p>
        )}
        <h2>Eventos</h2>
        <ul>
          {order.events.map((event) => (
            <li key={event.id}>
              {event.provider}: {event.type}
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
