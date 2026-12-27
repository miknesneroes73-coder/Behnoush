'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect } from 'react';
import { browserApi } from '@/lib/api';
import { t } from '@/lib/i18n';

const AdminContext = createContext({ email: '', role: 'STAFF', csrfToken: '' });

/** Sesión del panel: correo, rol y token CSRF. */
export function useAdmin() {
  return useContext(AdminContext);
}

const links = [
  { href: '/admin/productos', label: 'Productos', roles: ['ADMIN', 'STAFF'] },
  { href: '/admin/tienda', label: 'Tienda', roles: ['ADMIN'] },
  { href: '/admin/textos', label: 'Textos', roles: ['ADMIN'] },
  { href: '/admin/pedidos', label: 'Pedidos', roles: ['ADMIN', 'STAFF'] },
  { href: '/admin/mensajes', label: 'Mensajes', roles: ['ADMIN', 'STAFF'] },
  { href: '/admin/usuarios', label: 'Usuarios', roles: ['ADMIN'] },
];

/** Muestra el contenido solo si la sesión es ADMIN. */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { role } = useAdmin();
  if (role === 'ADMIN') return <>{children}</>;
  return (
    <section>
      <h1>Zona reservada</h1>
      <p>Esta parte del panel es solo para el rol ADMIN. El personal puede gestionar el catálogo, ver pedidos y leer mensajes.</p>
    </section>
  );
}

/** Marco del panel: comprueba la sesión y muestra solo las zonas del rol. */
export function AdminShell({
  email,
  role,
  csrfToken,
  children,
}: {
  email: string;
  role: string;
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
    <AdminContext.Provider value={{ email, role, csrfToken }}>
      <div className="admin-shell">
        <aside className="admin-side">
          <Link href="/admin/productos" className="display" style={{ fontSize: '1.6rem', padding: '0.4rem 0.75rem' }}>
            Benush
          </Link>
          <div className="admin-email">{email}</div>
          <div className="admin-email">{role === 'ADMIN' ? 'Rol ADMIN' : 'Rol personal'}</div>
          <nav>
            {links.filter((link) => link.roles.includes(role)).map((link) => (
              <Link key={link.href} href={link.href} className={pathname.startsWith(link.href) ? 'is-on' : ''}>
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="admin-foot">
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
