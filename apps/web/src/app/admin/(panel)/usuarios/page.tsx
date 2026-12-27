'use client';

import { useEffect, useState } from 'react';
import { AdminOnly, useAdmin } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';

type StaffUser = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'STAFF';
  active: boolean;
};

/** Cuentas del panel. Solo ADMIN. */
export default function UsersPage() {
  return (
    <AdminOnly>
      <UsersPanel />
    </AdminOnly>
  );
}

function UsersPanel() {
  const { csrfToken } = useAdmin();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'STAFF' as 'ADMIN' | 'STAFF' });

  function load() {
    return browserApi<StaffUser[]>('/api/admin/users').then(setUsers);
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await browserApi('/api/admin/users', { method: 'POST', csrf: csrfToken, json: form });
      setForm({ name: '', email: '', password: '', role: 'STAFF' });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo crear');
    }
  }

  async function save(user: StaffUser, patch: Partial<Pick<StaffUser, 'role' | 'active'>>) {
    setError('');
    try {
      await browserApi(`/api/admin/users/${user.id}`, { method: 'PATCH', csrf: csrfToken, json: patch });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo guardar');
    }
  }

  return (
    <section>
      <h1>Usuarios del panel</h1>
      <p>Las contraseñas se guardan cifradas. Las cuentas de ejemplo usan direcciones @example.com y solo sirven para la demostración.</p>
      {error ? <div className="error-box">{error}</div> : null}
      <form className="panel card" onSubmit={create} style={{ marginBottom: '1.2rem' }}>
        <h2>Nueva cuenta</h2>
        <label className="field">
          <span>Nombre</span>
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </label>
        <label className="field">
          <span>Correo</span>
          <input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input type="password" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        </label>
        <label className="field">
          <span>Rol</span>
          <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as 'ADMIN' | 'STAFF' })}>
            <option value="STAFF">Personal</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>
        <Button type="submit">Crear cuenta</Button>
      </form>
      <div className="panel card">
        <table>
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Rol</th>
              <th>Activa</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <strong>{user.name || user.email}</strong>
                  <br />
                  {user.email}
                </td>
                <td>
                  <select value={user.role} onChange={(event) => void save(user, { role: event.target.value as 'ADMIN' | 'STAFF' })}>
                    <option value="STAFF">Personal</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td>
                  <input type="checkbox" checked={user.active} onChange={(event) => void save(user, { active: event.target.checked })} aria-label={`Cuenta activa de ${user.email}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
