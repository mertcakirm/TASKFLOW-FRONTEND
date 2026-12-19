'use client';

import { TransferButton } from '@/components/projects';
import { ConfirmButton, FilterSelect, PageHeader, Pager, QueryView, SearchBox } from '@/components/ui';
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
  const owned =
    remove.error instanceof ApiError && remove.error.code === 'USER_OWNS_PROJECTS' ? ((remove.error.details ?? []) as OwnedProject[]) : [];
  return (
    <li className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {user.name} {isMe && <span className="font-normal text-muted">({t.common.you})</span>}
        </p>
        <p className="truncate text-xs text-muted">
          {user.email} · {t.role[user.role]}
          {user.totpEnabledAt && ` · ${t.users.twoFactorOn}`}
        </p>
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
                <p>{t.users.ownsProjects}</p>
                <ul className="divide-y divide-line rounded-md border border-line">
                  {owned.map((project) => (
                    <li key={project.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="min-w-0 break-words">
                        {project.name} {project.deletedAt && <span className="text-muted">({t.users.deletedProject})</span>}
                      </span>
                      {/* Sunucu yalnızca sahibi artık yönetici değilse başkasının devretmesine izin verir */}
                      {user.role !== 'manager' && <TransferButton project={{ ...project, ownerId: user.id }} onDone={() => remove.reset()} />}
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
      <PageHeader title={t.nav.users} />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox label={t.users.search} value={search} onChange={(value) => setFilters({ search: value })} />
        <FilterSelect label={t.field.role} all={`${t.field.role}: ${t.common.all}`} value={role} options={t.role} onChange={(value) => setFilters({ role: value })} />
      </div>
      <div className="panel">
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
