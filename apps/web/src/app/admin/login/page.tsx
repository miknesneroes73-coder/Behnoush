'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { t } from '@/lib/i18n';

/** Acceso al panel de administración. */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await browserApi('/api/admin/login', { method: 'POST', json: { email, password } });
      router.push('/admin/productos');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('states.error'));
      setPending(false);
    }
  }

  return (
    <main className="wrap" style={{ maxWidth: 480, padding: '4rem 0' }}>
      <div className="kicker">Benush</div>
      <h1 className="display" style={{ fontSize: '2.6rem' }}>
        {t('admin.loginTitle')}
      </h1>
      <p>{t('admin.loginHelp')}</p>
      <form className="panel card" onSubmit={submit}>
        {error ? <div className="error-box">{error}</div> : null}
        <label className="field">
          <span>{t('admin.email')}</span>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="field">
          <span>{t('admin.password')}</span>
          <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <Button type="submit" disabled={pending}>
          {pending ? t('states.loading') : t('admin.enter')}
        </Button>
      </form>
    </main>
  );
}
