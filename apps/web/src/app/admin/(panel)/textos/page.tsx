'use client';

import { AdminOnly } from '@/components/admin-shell';
import { ContentForm } from '@/components/content-form';

/** Edición de textos de la web. Solo ADMIN. */
export default function TextsPage() {
  return (
    <AdminOnly>
      <ContentForm title="Textos e imágenes de la tienda" groups={['web']} />
    </AdminOnly>
  );
}
