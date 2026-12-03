'use client';

import { ContentForm } from '@/components/content-form';

export default function ShopSettingsPage() {
  return <ContentForm title="Dirección, horario y pagos" groups={['tienda', 'pago']} />;
}
