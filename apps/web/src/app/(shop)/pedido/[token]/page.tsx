'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { OrderView, PaymentStart, ShopContent } from '@/lib/types';

const statusKey: Record<string, string> = {
  pending: 'order.pending',
  paid: 'order.paid',
  failed: 'order.failed',
  cancelled: 'order.cancelled',
  refunded: 'order.refunded',
};

/** Consulta pública de un pedido por su token. */
export default function OrderPage() {
  const params = useParams<{ token: string }>();
  const search = useSearchParams();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [content, setContent] = useState<ShopContent | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (search.get('pago') === 'ok') {
          await browserApi('/api/payments/stripe/confirm', {
            method: 'POST',
            json: { publicToken: params.token },
          }).catch(() => undefined);
        }
        const [nextOrder, nextContent] = await Promise.all([
          browserApi<OrderView>(`/api/orders/token/${params.token}`),
          browserApi<ShopContent>('/api/content?locale=es'),
        ]);
        if (active) {
          setOrder(nextOrder);
          setContent(nextContent);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : t('states.error'));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [params.token, search]);

  if (error) return <section className="wrap section"><div className="error-box">{error}</div></section>;
  if (!order) return <section className="wrap section">{t('states.loading')}</section>;

  const instructions: PaymentStart['instructions'] | undefined =
    order.paymentMethod === 'transfer' && content
      ? {
          iban: content.iban,
          accountHolder: content.iban_holder,
          bankName: content.bank_name,
          reference: order.number,
          amountCents: order.totalCents,
        }
      : undefined;

  return (
    <section className="wrap section" style={{ paddingTop: '2rem' }}>
      <div className="kicker">{t('order.kicker')}</div>
      <h1 className="display" style={{ fontSize: '3rem', marginTop: 0 }}>
        {order.number}
      </h1>
      <span className={order.paymentStatus === 'paid' ? 'badge' : 'badge badge-warn'}>
        {t(statusKey[order.paymentStatus] || 'states.error')}
      </span>
      {order.paymentStatus === 'pending' && instructions ? (
        <div className="notice">
          <h2>{t('order.transferTitle')}</h2>
          <p>
            {t('order.iban')}: <strong>{instructions.iban}</strong>
          </p>
          <p>
            {t('order.holder')}: {instructions.accountHolder}
          </p>
          <p>
            {t('order.bank')}: {instructions.bankName}
          </p>
          <p>
            {t('order.reference')}: <strong>{instructions.reference}</strong>
          </p>
          <p>
            {t('order.amount')}: <strong>{formatEuro(instructions.amountCents)}</strong>
          </p>
        </div>
      ) : null}
      {order.paymentStatus === 'failed' && order.providerMode === 'mock' ? (
        <p>
          <Button asChild>
            <Link href={`/pago/simulacion?token=${order.publicToken}`}>{t('order.retry')}</Link>
          </Button>
        </p>
      ) : null}
      <div className="panel card" style={{ marginTop: '1rem' }}>
        <h2>{t('order.items')}</h2>
        {order.items.map((item) => (
          <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.7rem 0', borderBottom: '1px solid #f4ebdf' }}>
            <div>
              {item.name} × {item.quantity}
            </div>
            <strong>{formatEuro(item.lineCents)}</strong>
          </div>
        ))}
        <p className="display" style={{ fontSize: '2rem' }}>
          {formatEuro(order.totalCents)}
        </p>
        <p>
          {order.customerName}
          <br />
          {order.email}
          <br />
          {order.addressLine}, {order.postalCode} {order.city}
        </p>
      </div>
    </section>
  );
}
