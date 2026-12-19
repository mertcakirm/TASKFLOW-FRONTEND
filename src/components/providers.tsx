'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { errorText } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/queries';
import { dismissToast, showToast, useToasts } from '@/lib/toast';

const codeOf = (error: unknown) => (error instanceof ApiError ? error.code : undefined);

function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [client] = useState(() => {
    const handle = (error: unknown) => {
      if (codeOf(error) === 'TWO_FACTOR_SETUP_REQUIRED') router.push('/settings');
      // Yetki hatası çoğu zaman rolün değiştiğini gösterir
      if (codeOf(error) === 'FORBIDDEN') client.invalidateQueries({ queryKey: ['users', 'me'] });
    };
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({
        onError: (error) => {
          handle(error);
          if (codeOf(error) === 'TWO_FACTOR_SETUP_REQUIRED') showToast(errorText(error), true);
        },
      }),
      mutationCache: new MutationCache({
        onError: (error, _variables, _result, mutation) => {
          handle(error);
          if (!mutation.meta?.inline || codeOf(error) === 'TWO_FACTOR_SETUP_REQUIRED') showToast(errorText(error), true);
        },
      }),
      defaultOptions: {
        queries: {
          // Veri 1 dakika taze sayılır, 30 dakika bellekte kalır: sayfalar arasında gezinmek yeni istek atmaz.
          // Kullanıcının kendi değişiklikleri beklemez, ilgili kayıtlar hemen tazelenir (useSend)
          staleTime: 60_000,
          gcTime: 30 * 60_000,
          refetchOnWindowFocus: false,
          // Yalnızca geçici sorunlar yeniden denenir
          retry: (count, error) => count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
        },
      },
    });
    return client;
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function Toasts() {
  const t = useT();
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 md:bottom-4 flex flex-col items-center gap-2 sm:items-end">
      {toasts.map(({ id, text, error }) => (
        <div
          key={id}
          className="panel-strong pointer-events-auto flex max-w-md items-start gap-3 px-4 py-3 text-sm font-medium"
        >
          {error ? <CircleAlert aria-hidden className="size-5 shrink-0 text-danger" /> : <CircleCheck aria-hidden className="size-5 shrink-0 text-ok" />}
          <span>{text}</span>
          <button type="button" aria-label={t.common.close} className="mt-0.5 text-muted hover:text-ink" onClick={() => dismissToast(id)}>
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

const noop = () => () => {};

export function Providers({ children }: { children: ReactNode }) {
  // Oturum, dil ve tema tarayıcıda durur; sunucuda çizilecek bir şey yoktur
  const inBrowser = useSyncExternalStore(noop, () => true, () => false);
  const session = useSession();
  if (!inBrowser) return null;
  // key: başka bir kullanıcı giriş yapınca öncekinin önbelleği hiç taşınmaz
  return (
    <QueryProvider key={session?.user.id ?? 'guest'}>
      {children}
      <Toasts />
    </QueryProvider>
  );
}
