import Link from 'next/link';
import { t } from '@/lib/i18n';

export default function NotFound() {
  return (
    <section className="wrap section">
      <h1 className="display">{t('states.notFound')}</h1>
      <Link href="/">{t('nav.home')}</Link>
    </section>
  );
}
