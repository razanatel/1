import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <main className="home">
      <h1>{t('title')}</h1>
      <p>{t('subtitle')}</p>
      <Link className="switch" href="/" locale={locale === 'ar' ? 'en' : 'ar'}>
        {t('switch')}
      </Link>
    </main>
  );
}
