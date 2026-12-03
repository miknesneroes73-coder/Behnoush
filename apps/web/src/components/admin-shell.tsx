'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect } from 'react';
import { browserApi } from '@/lib/api';
import { t } from '@/lib/i18n';

const AdminContext = createContext({ email: '', csrfToken: '' });

export function useAdmin() {
  return useContext(AdminContext);
}

const links = [
  ['/admin/productos', 'Productos'],
  ['/admin/tienda', 'Tienda'],
  ['/admin/textos', 'Textos'],
  ['/admin/pedidos', 'Pedidos'],
  ['/admin/mensajes', 'Mensajes'],
];

export function AdminShell({
  email,
  csrfToken,
  children,
}: {
  email: string;
  csrfToken: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    document.body.classList.add('admin');
    return () => document.body.classList.remove('admin');
  }, []);

  async function logout() {
    await browserApi('/api/admin/logout', { method: 'POST', csrf: csrfToken, json: {} }).catch(() => undefined);
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <AdminContext.Provider value={{ email, csrfToken }}>
      <div className="admin-shell">
        <aside className="admin-side">
          <Link href="/admin/productos" className="display" style={{ fontSize: '1.6rem', padding: '0.4rem 0.75rem' }}>
            Behonush
          </Link>
          <div style={{ padding: '0 0.75rem 0.8rem', opacity: 0.75 }}>{email}</div>
          <nav>
            {links.map(([href, key]) => (
              <Link key={href} href={href} className={pathname.startsWith(href) ? 'is-on' : ''}>
                {key}
              </Link>
            ))}
          </nav>
          <div style={{ marginTop: 'auto' }}>
            <Link href="/">{t('admin.viewShop')}</Link>
            <button type="button" onClick={() => void logout()}>
              {t('admin.logout')}
            </button>
          </div>
        </aside>
        <div className="admin-main">{children}</div>
      </div>
    </AdminContext.Provider>
  );
}
