'use client';

import { useParams } from 'next/navigation';
import { ProductEditor } from '@/components/product-editor';

/** Edición de un producto. */
export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  return <ProductEditor id={params.id} />;
}
