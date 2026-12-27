import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { apiOrigin } from '@/lib/api';

/** Comprueba la sesión del panel antes de pintar las pantallas internas. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const token = jar.get('behonush_admin')?.value;
  if (!token) redirect('/admin/login');
  const response = await fetch(`${apiOrigin()}/api/admin/me`, {
    headers: { cookie: `behonush_admin=${token}` },
    cache: 'no-store',
  });
  if (!response.ok) redirect('/admin/login');
  const me = (await response.json()) as { email: string; role: string; csrfToken: string };
  return (
    <AdminShell email={me.email} role={me.role} csrfToken={me.csrfToken}>
      {children}
    </AdminShell>
  );
}
