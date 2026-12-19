'use client';

import { FolderKanban, KeyRound, Mail, Recycle, User } from 'lucide-react';
import { FilterSelect, PageHeader, Pager, QueryView, Toolbar } from '@/components/ui';
import { formatDateTime, formatValue } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useFilters, useList } from '@/lib/queries';
import type { AuditLog } from '@/lib/types';
import { withQuery } from '@/lib/utils';

const icons = { user: User, invitation: Mail, two_factor: KeyRound, project: FolderKanban };

export default function AuditLogsPage() {
  const t = useT();
  const [{ page, action }, setFilters] = useFilters();
  // Kayıtlar her işlemde değişir; sayfa açıldığında önbellek gösterilir ve arkada tazelenir
  const query = useList<AuditLog>(withQuery('/audit-logs', { page, limit: 20, action }), { staleTime: 0 });
  return (
    <>
      <PageHeader title={t.nav.audit} hint={t.audit.hint} />
      <Toolbar>
        <FilterSelect label={t.audit.action} all={`${t.audit.action}: ${t.common.all}`} value={action} options={t.audit.actions} onChange={(value) => setFilters({ action: value })} />
      </Toolbar>
      <div className="panel overflow-hidden">
        <QueryView query={query} empty={t.audit.empty}>
          {(logs, pagination) => (
            <>
              <ul className="divide-y divide-line">
                {logs.map(({ id, actorEmail, action, targetId, details, createdAt }) => {
                  const Icon = icons[action.split('.')[0] as keyof typeof icons] ?? Recycle;
                  return (
                    <li key={id} className="flex gap-3 px-5 py-3.5 text-sm">
                      <span className="tint flex size-9 shrink-0 items-center justify-center rounded-xl text-accent">
                        <Icon aria-hidden className="size-4.5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-semibold">{t.audit.actions[action] ?? action}</p>
                        <p className="flex flex-wrap gap-x-3 text-xs break-all text-muted">
                          <span>{actorEmail ?? t.audit.system}</span>
                          {targetId && <span>#{targetId}</span>}
                          {Object.entries(details ?? {}).map(([key, value]) => (
                            <span key={key}>
                              {t.audit.details[key] ?? key}:{' '}
                              <span className="text-ink">
                                {key === 'fields' && Array.isArray(value)
                                  ? value.map((field) => t.field[field as keyof typeof t.field] ?? field).join(', ')
                                  : formatValue(key, value, t.role)}
                              </span>
                            </span>
                          ))}
                        </p>
                      </div>
                      <time dateTime={createdAt} className="shrink-0 pt-0.5 text-xs text-muted">
                        {formatDateTime(createdAt)}
                      </time>
                    </li>
                  );
                })}
              </ul>
              <Pager pagination={pagination} onPage={(page) => setFilters({ page })} />
            </>
          )}
        </QueryView>
      </div>
    </>
  );
}
