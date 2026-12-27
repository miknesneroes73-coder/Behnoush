'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import { t } from '@/lib/i18n';

type AdminOrder = {
  id: string;
  number: string;
  customerName: string;
  email: string;
  totalCents: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
};

/** Listado de pedidos del panel. */
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    browserApi<AdminOrder[]>('/api/admin/orders').then(setOrders).catch((reason: Error) => setError(reason.message));
  }, []);

  return (
    <section>
      <h1 className="display" style={{ fontSize: '2.4rem' }}>
        {t('admin.orders')}
      </h1>
      {error ? <div className="error-box">{error}</div> : null}
      {orders.length === 0 ? <p>{t('admin.emptyOrders')}</p> : null}
      <table className="table">
        <thead>
          <tr>
            <th>{t('order.kicker')}</th>
            <th>{t('checkout.name')}</th>
            <th>{t('admin.payment')}</th>
            <th>{t('cart.total')}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link href={`/admin/pedidos/${order.id}`}>
                  <strong>{order.number}</strong>
                </Link>
                <div>{new Date(order.createdAt).toLocaleString('es-ES')}</div>
              </td>
              <td>
                {order.customerName}
                <div>{order.email}</div>
              </td>
              <td>
                {order.paymentMethod}
                <div className="status">{order.paymentStatus}</div>
              </td>
              <td>{formatEuro(order.totalCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
