import type { Metadata } from 'next';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Benush', template: '%s · Benush' },
  description: 'Benush. Tienda del obrador.',
  icons: { icon: '/favicon.svg' },
};

export const dynamic = 'force-dynamic';

/** Documento raíz: idioma, tipografías y metadatos de Benush. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="font-sans">{children}</body>
    </html>
  );
}
