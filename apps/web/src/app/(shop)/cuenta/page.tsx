'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';

/** Alta y acceso de la cuenta de cliente. */
export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      if (mode === 'register') {
        await browserApi('/api/account/register', { method: 'POST', json: { name, email, password } });
      } else {
        await browserApi('/api/account/login', { method: 'POST', json: { email, password } });
      }
      router.push('/cuenta/pedidos');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo entrar');
      setPending(false);
    }
  }

  return (
    <section className="wrap section" style={{ maxWidth: 520 }}>
      <p className="eyebrow">Clientes</p>
      <h1>Tu cuenta</h1>
      <p>Sirve para ver los pedidos hechos con tu correo. Comprar no exige cuenta. No abre el panel de la tienda.</p>
      <form className="panel card" onSubmit={submit}>
        {error ? <div className="error-box">{error}</div> : null}
        {mode === 'register' ? (
          <label className="field">
            <span>Nombre</span>
            <input required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
        ) : null}
        <label className="field">
          <span>Correo</span>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <Button type="submit" disabled={pending}>
          {pending ? 'Un momento…' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}
        </Button>
        <p>
          <button type="button" className="btn btn-ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'No tengo cuenta' : 'Ya tengo cuenta'}
          </button>
        </p>
        <p>
          <Link href="/admin/login">Acceso del personal</Link>
        </p>
      </form>
    </section>
  );
}
