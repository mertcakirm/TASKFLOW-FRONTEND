'use client';

import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { TransferButton } from '@/components/projects';
import { Avatar, ConfirmButton, FilterSelect, PageHeader, Pager, QueryView, SearchBox, Toolbar } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useFilters, useList, useMe, useSend } from '@/lib/queries';
import type { User } from '@/lib/types';
import { withQuery } from '@/lib/utils';

type OwnedProject = { id: string; name: string; deletedAt: string | null };

function UserRow({ user, isMe }: { user: User; isMe: boolean }) {
  const t = useT();
  const path = `/users/${user.id}`;
  const role = user.role === 'manager' ? 'user' : 'manager';
  const changeRole = useSend(() => [path, { method: 'PATCH', body: { role } }], { invalidates: ['/users'], inline: true });
  const reset = useSend(() => [`${path}/2fa`, { method: 'DELETE' }], { invalidates: ['/users'], inline: true });
  // Görevlerde atanan kişi boşalır, üyelikleri düşer
  const remove = useSend(() => [path, { method: 'DELETE' }], { invalidates: ['/users', '/tasks', '/projects'], inline: true });
  // Devredilenler yalnızca o silme denemesinin listesinden düşer; yeni denemede sunucunun listesi geçerlidir
  const [moved, setMoved] = useState<{ error: unknown; ids: string[] }>({ error: null, ids: [] });
  const movedIds = moved.error === remove.error ? moved.ids : [];
  const owned =
    remove.error instanceof ApiError && remove.error.code === 'USER_OWNS_PROJECTS'
      ? ((remove.error.details ?? []) as OwnedProject[]).filter(({ id }) => !movedIds.includes(id))
      : [];
  return (
    <li className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={user.name} large />
        <div className="min-w-0">
        <p className="truncate font-medium">
          {user.name} {isMe && <span className="font-normal text-muted">({t.common.you})</span>}
        </p>
        <p className="truncate text-xs text-muted">
          {user.email}
        </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {user.totpEnabledAt && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ok">
            <ShieldCheck aria-hidden className="size-4" />
            {t.users.twoFactorOn}
          </span>
        )}
        <span className={`tint rounded-full px-2.5 py-1 text-xs font-semibold ${user.role === 'manager' ? 'text-accent' : 'text-muted'}`}>{t.role[user.role]}</span>
      </div>
      {!isMe && (
        <div className="flex flex-wrap gap-2">
          <ConfirmButton
            variant="secondary"
            label={role === 'manager' ? t.users.makeManager : t.users.makeUser}
            message={t.users.roleConfirm(user.name, t.role[role])}
            mutation={changeRole}
          />
          {user.totpEnabledAt && <ConfirmButton variant="secondary" label={t.users.reset2fa} message={t.users.reset2faConfirm(user.name)} mutation={reset} />}
          <ConfirmButton label={t.common.delete} title={t.users.delete} message={t.users.deleteConfirm(user.name)} mutation={remove}>
            {owned.length > 0 && (
              <div className="space-y-2 text-sm">
                <p>{user.role === 'manager' ? t.users.ownerIsManager(user.name) : t.users.ownsProjects}</p>
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {owned.map((project) => (
                    <li key={project.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="min-w-0 break-words">
                        {project.name} {project.deletedAt && <span className="text-muted">({t.users.deletedProject})</span>}
                      </span>
                      {/* Sunucu yalnızca sahibi artık yönetici değilse başkasının devretmesine izin verir */}
                      {user.role !== 'manager' && <TransferButton project={{ ...project, ownerId: user.id }} onDone={() => (owned.length === 1 ? remove.reset() : setMoved({ error: remove.error, ids: [...movedIds, project.id] }))} />}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </ConfirmButton>
        </div>
      )}
    </li>
  );
}

export default function UsersPage() {
  const t = useT();
  const me = useMe();
  const [{ page, role, search }, setFilters] = useFilters();
  const query = useList<User>(withQuery('/users', { page, limit: 20, role, search, sortBy: 'name', sortOrder: 'asc' }));
  return (
    <>
      <PageHeader title={t.nav.users} hint={t.users.hint} />
      <Toolbar>
        <SearchBox label={t.users.search} value={search} onChange={(value) => setFilters({ search: value })} />
        <FilterSelect label={t.field.role} all={`${t.field.role}: ${t.common.all}`} value={role} options={t.role} onChange={(value) => setFilters({ role: value })} />
      </Toolbar>
      <div className="panel overflow-hidden">
        <QueryView query={query} empty={t.users.empty}>
          {(users, pagination) => (
            <>
              <ul className="divide-y divide-line">
                {users.map((user) => (
                  <UserRow key={user.id} user={user} isMe={user.id === me.id} />
                ))}
              </ul>
              <Pager pagination={pagination} onPage={(page) => setFilters({ page })} />
            </>
          )}
        </QueryView>
      </div>
    </>
  );
}
