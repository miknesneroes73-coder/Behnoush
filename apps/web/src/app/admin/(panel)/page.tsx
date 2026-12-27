import { redirect } from 'next/navigation';

/** Entrada del panel: redirige al listado de productos. */
export default function AdminIndex() {
  redirect('/admin/productos');
}
