import { CartProvider } from '@/components/cart';
import { SiteFooter, SiteHeader } from '@/components/chrome';
import { getContent } from '@/lib/api';

/** Marco público: cabecera, cesta y pie. */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  return (
    <CartProvider>
      <SiteHeader content={content} />
      <main>{children}</main>
      <SiteFooter content={content} />
    </CartProvider>
  );
}
