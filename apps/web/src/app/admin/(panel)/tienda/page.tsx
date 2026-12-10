'use client';

import { AdminOnly } from '@/components/admin-shell';
import { ContentForm } from '@/components/content-form';

export default function ShopSettingsPage() {
  return (
    <AdminOnly>
      <ContentForm title="Dirección, horario y pagos" groups={['tienda', 'pago']} />
    </AdminOnly>
  );
}
