'use client';

import { FilterSelect, PageHeader, Pager, QueryView } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useFilters, useList } from '@/lib/queries';
import type { AuditLog } from '@/lib/types';
import { withQuery } from '@/lib/utils';

export default function AuditLogsPage() {
  const t = useT();
  const [{ page, action }, setFilters] = useFilters();
  // Kayıtlar her işlemde değişir; sayfa açıldığında önbellek gösterilir ve arkada tazelenir
  const query = useList<AuditLog>(withQuery('/audit-logs', { page, limit: 20, action }), { staleTime: 0 });
  return (
    <>
      <PageHeader title={t.nav.audit} />
      <div className="mb-4">
        <FilterSelect label={t.audit.action} all={`${t.audit.action}: ${t.common.all}`} value={action} options={t.audit.actions} onChange={(value) => setFilters({ action: value })} />
      </div>
      <div className="panel">
        <QueryView query={query} empty={t.audit.empty}>
          {(logs, pagination) => (
            <>
              <ul className="divide-y divide-line">
                {logs.map(({ id, actorEmail, action, targetId, details, createdAt }) => (
                  <li key={id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:gap-4">
                    <span className="shrink-0 text-xs text-muted sm:w-40 sm:pt-0.5">{formatDateTime(createdAt)}</span>
                    <div className="min-w-0 space-y-0.5">
                      <p>
                        <span className="font-medium">{t.audit.actions[action] ?? action}</span>{' '}
                        <span className="text-muted">· {actorEmail ?? t.audit.system}</span>
                      </p>
                      <p className="font-mono text-xs break-all text-muted">
                        {targetId} {details && JSON.stringify(details)}
                      </p>
                    </div>
                  </li>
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
