'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { LoginForm } from '@/components/auth';
import { Preferences } from '@/components/preferences';
import { Button } from '@/components/ui';
import { api, getSession, setSession } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useMe, useSession } from '@/lib/queries';

function Shell({ children }: { children: ReactNode }) {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const logout = () => {
    const refreshToken = getSession()?.refreshToken;
    router.replace('/login');
    setSession(null);
    // Sunucuya ulaşılamasa da bu cihazdaki oturum kapanmış olur
    api('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
  };

  const link = (href: string, label: string) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? 'page' : undefined}
          onClick={() => setOpen(false)}
          className={`flex min-h-10 items-center rounded-md px-3 text-sm ${active ? 'bg-sunken font-semibold' : 'text-muted hover:bg-sunken hover:text-ink'}`}
        >
          {label}
        </Link>
      </li>
    );
  };

  return (
    <div className="md:grid md:min-h-dvh md:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3">
        {t.common.skip}
      </a>
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-4 py-3 md:py-5">
          <Link href="/" className="text-lg font-semibold tracking-tight text-accent">
            TaskFlow
          </Link>
          <Button small className="md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            {t.common.menu}
          </Button>
        </div>
        <div id="menu" className={`${open ? 'flex' : 'hidden'} flex-col gap-6 px-3 pb-4 md:flex md:h-[calc(100%-4.5rem)]`}>
          <nav className="space-y-6">
            <ul className="space-y-0.5">
              {link('/', t.nav.overview)}
              {link('/projects', t.nav.projects)}
              {link('/tasks', t.nav.tasks)}
            </ul>
            {me.role === 'manager' && (
              <div>
                <p className="px-3 pb-1 text-xs text-muted">{t.nav.admin}</p>
                <ul className="space-y-0.5">
                  {link('/admin/users', t.nav.users)}
                  {link('/admin/invitations', t.nav.invitations)}
                  {link('/admin/audit-logs', t.nav.audit)}
                  {link('/trash', t.nav.trash)}
                </ul>
              </div>
            )}
          </nav>
          <div className="mt-auto space-y-3">
            <ul>{link('/settings', t.nav.settings)}</ul>
            <Preferences />
            <div className="flex items-center justify-between gap-2 border-t border-line px-1 pt-3">
              <div className="min-w-0 text-sm">
                <p className="truncate font-medium">{me.name}</p>
                <p className="text-xs text-muted">{t.role[me.role]}</p>
              </div>
              <Button small variant="ghost" onClick={logout}>
                {t.nav.logout}
              </Button>
            </div>
          </div>
        </div>
      </aside>
      <main id="content" className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}

// Oturum yoksa giriş formu aynı adreste açılır; giriş yapınca istenen sayfa kaybolmaz
export default function AppLayout({ children }: { children: ReactNode }) {
  return useSession() ? <Shell>{children}</Shell> : <LoginForm />;
}
