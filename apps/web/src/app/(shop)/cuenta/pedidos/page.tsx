'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { browserApi } from '@/lib/api';
import { formatEuro } from '@/lib/format';
import type { OrderView } from '@/lib/types';

/** Pedidos asociados al correo de la cuenta de cliente. */
export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    browserApi<OrderView[]>('/api/account/orders')
      .then(setOrders)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  if (error) {
    return (
      <section className="wrap section">
        <h1>Tus pedidos</h1>
        <p>{error}</p>
        <Link href="/cuenta">Entrar en tu cuenta</Link>
      </section>
    );
  }
  if (!orders) return <section className="wrap section">Cargando…</section>;

  return (
    <section className="wrap section">
      <h1>Tus pedidos</h1>
      <p>Aparecen los pedidos hechos con el correo de esta cuenta.</p>
      {orders.length === 0 ? <p>Todavía no hay pedidos con este correo.</p> : null}
      <div className="product-grid">
        {orders.map((order) => (
          <article className="panel card" key={order.publicToken}>
            <h2>{order.number}</h2>
            <p>
              {formatEuro(order.totalCents)} · {order.paymentStatus}
            </p>
            <Link href={`/pedido/${order.publicToken}`}>Ver pedido</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
