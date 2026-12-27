'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { t } from '@/lib/i18n';

function MockPayment() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token') || '';
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function finish(outcome: 'paid' | 'failed') {
    setPending(true);
    setError('');
    try {
      await browserApi('/api/payments/mock/complete', { method: 'POST', json: { publicToken: token, outcome } });
      router.push(`/pedido/${token}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('states.error'));
      setPending(false);
    }
  }

  return (
    <section className="wrap section" style={{ paddingTop: '2.5rem', maxWidth: 760 }}>
      <div className="notice">
        <div className="kicker">{t('mockPay.kicker')}</div>
        <h1 className="display" style={{ fontSize: '2.8rem' }}>
          {t('mockPay.title')}
        </h1>
        <p>{t('mockPay.body')}</p>
      </div>
      {error ? <div className="error-box">{error}</div> : null}
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
        <Button type="button" disabled={pending || !token} onClick={() => finish('paid')}>
          {pending ? t('mockPay.working') : t('mockPay.pay')}
        </Button>
        <Button type="button" variant="ghost" disabled={pending || !token} onClick={() => finish('failed')}>
          {t('mockPay.fail')}
        </Button>
      </div>
    </section>
  );
}

/** Simulación de pago fuera de producción. */
export default function MockPaymentPage() {
  return (
    <Suspense fallback={<section className="wrap section">{t('states.loading')}</section>}>
      <MockPayment />
    </Suspense>
  );
}
