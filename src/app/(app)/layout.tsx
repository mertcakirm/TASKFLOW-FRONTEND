'use client';

import { FolderKanban, History, LayoutDashboard, ListTodo, LogOut, Mail, Menu, Settings, Trash2, Users, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { LoginForm } from '@/components/auth';
import { Preferences } from '@/components/preferences';
import { Avatar, Button } from '@/components/ui';
import { Logo } from '@/components/logo';
import { api, getSession, setSession } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useMe, useSession } from '@/lib/queries';

function Shell({ children }: { children: ReactNode }) {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();

  const logout = () => {
    const refreshToken = getSession()?.refreshToken;
    router.replace('/login');
    setSession(null);
    // Sunucuya ulaşılamasa da bu cihazdaki oturum kapanmış olur
    api('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const main: [string, string, LucideIcon][] = [
    ['/', t.nav.overview, LayoutDashboard],
    ['/projects', t.nav.projects, FolderKanban],
    ['/tasks', t.nav.tasks, ListTodo],
  ];
  // Alt çubukta kendi sekmesi olmayan sayfalar Menü sekmesine aittir
  const found = main.findIndex(([href]) => isActive(href));
  const tab = found < 0 ? main.length : found;

  const link = (href: string, label: string, Icon: LucideIcon) => (
    <li key={href}>
      <Link
        href={href}
        aria-current={isActive(href) ? 'page' : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm ${isActive(href) ? 'btn-primary font-semibold' : 'font-medium text-muted hover:bg-sunken hover:text-ink'}`}
      >
        <Icon aria-hidden className="size-4.5 shrink-0" />
        {label}
      </Link>
    </li>
  );
  const admin = me.role === 'manager' && (
    <div>
      <p className="px-3 pb-2 text-xs font-semibold text-muted">{t.nav.admin}</p>
      <ul className="space-y-1">
        {link('/admin/users', t.nav.users, Users)}
        {link('/admin/invitations', t.nav.invitations, Mail)}
        {link('/admin/audit-logs', t.nav.audit, History)}
        {link('/trash', t.nav.trash, Trash2)}
      </ul>
    </div>
  );
  const account = (
    <div className="mt-auto space-y-3">
      <ul>{link('/settings', t.nav.settings, Settings)}</ul>
      <Preferences />
      <div className="flex items-center gap-3 rounded-xl bg-sunken p-2.5">
        <Avatar name={me.name} large />
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-semibold">{me.name}</p>
          <p className="text-xs text-muted">{t.role[me.role]}</p>
        </div>
        <Button small variant="ghost" className="!px-2" aria-label={t.nav.logout} title={t.nav.logout} onClick={logout}>
          <LogOut aria-hidden className="size-4.5" />
        </Button>
      </div>
    </div>
  );
  const tabClass = (active: boolean) =>
    `relative flex min-h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-full text-[0.6875rem] ${active ? 'font-bold text-accent' : 'font-semibold text-muted'}`;

  return (
    <div className="md:grid md:grid-cols-[17rem_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-solid focus:p-3">
        {t.common.skip}
      </a>
      <header className="px-4 pt-4 md:hidden">
        <Link href="/" className="inline-block">
          <Logo />
        </Link>
      </header>
      <aside className="sticky top-0 hidden h-dvh py-3 pl-3 md:block">
        <div className="panel flex h-full flex-col overflow-y-auto">
          <Link href="/" className="p-5">
            <Logo />
          </Link>
          <div className="flex flex-1 flex-col gap-6 px-3 pb-3">
            <nav className="space-y-6">
              <ul className="space-y-1">{main.map((item) => link(...item))}</ul>
              {admin}
            </nav>
            {account}
          </div>
        </div>
      </aside>
      <main id="content" className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:py-8">
        {children}
      </main>

      <nav className="liquid fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-full p-1.5 md:hidden">
        <div className="relative grid grid-cols-4">
          <span aria-hidden className="liquid-drop absolute inset-y-0 left-0 w-1/4 rounded-full" style={{ transform: `translateX(${tab * 100}%)` }} />
          {main.map(([href, label, Icon], index) => (
            <Link key={href} href={href} aria-current={index === tab ? 'page' : undefined} className={tabClass(index === tab)}>
              <Icon aria-hidden className="size-5" />
              {label}
            </Link>
          ))}
          <button type="button" popoverTarget="menu" className={tabClass(tab === main.length)}>
            <Menu aria-hidden className="size-5" />
            {t.common.menu}
          </button>
        </div>
      </nav>
      {/* Esc, dışına dokununca kapanma ve odağın geri dönmesi tarayıcıdan gelir */}
      <div
        id="menu"
        popover="auto"
        onClick={(event) => (event.target as Element).closest('a') && event.currentTarget.hidePopover()}
        className="liquid liquid-menu fixed inset-x-3 top-auto bottom-22 mx-auto max-h-[calc(100dvh-7rem)] w-auto max-w-md space-y-4 rounded-3xl p-3 text-ink md:hidden"
      >
        {admin}
        {account}
      </div>
    </div>
  );
}

// Oturum yoksa giriş formu aynı adreste açılır; giriş yapınca istenen sayfa kaybolmaz
export default function AppLayout({ children }: { children: ReactNode }) {
  return useSession() ? <Shell>{children}</Shell> : <LoginForm />;
}
