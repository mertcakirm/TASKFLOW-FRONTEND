'use client';

import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useT();
  return (
    <main className="mx-auto max-w-sm space-y-3 px-4 py-24">
      <h1>{t.crashed}</h1>
      <Button onClick={reset}>{t.common.retry}</Button>
    </main>
  );
}
