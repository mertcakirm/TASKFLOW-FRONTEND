'use client';

import Link from 'next/link';
import { useT } from '@/lib/i18n';

export default function NotFound() {
  const t = useT();
  return (
    <main className="mx-auto max-w-sm space-y-3 px-4 py-24">
      <h1>{t.notFound}</h1>
      <Link href="/" className="link">
        {t.toOverview}
      </Link>
    </main>
  );
}
