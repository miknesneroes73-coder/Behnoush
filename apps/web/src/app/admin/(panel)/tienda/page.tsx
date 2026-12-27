'use client';

import { AdminOnly } from '@/components/admin-shell';
import { ContentForm } from '@/components/content-form';

/** Datos de la tienda y de cobro. Solo ADMIN. */
export default function ShopSettingsPage() {
  return (
    <AdminOnly>
      <ContentForm title="Dirección, horario y pagos" groups={['tienda', 'pago']} />
    </AdminOnly>
  );
}
