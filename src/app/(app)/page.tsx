'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { TaskList } from '@/components/tasks';
import { PageHeader, Panel, Progress, QueryView, StatusDot } from '@/components/ui';
import { formatPercent } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useApi, useList, useMe } from '@/lib/queries';
import type { ProjectProgress, Summary, Task } from '@/lib/types';

function Count({ href, label, value, danger }: { href: string; label: ReactNode; value: number; danger?: boolean }) {
  return (
    <Link href={href} className="flex flex-col gap-1 bg-surface p-4 hover:bg-sunken">
      <span className="flex items-center gap-2 text-sm whitespace-nowrap text-muted">{label}</span>
      <span className={`text-2xl font-semibold tabular-nums ${danger ? 'text-danger' : ''}`}>{value}</span>
    </Link>
  );
}

export default function OverviewPage() {
  const t = useT();
  const me = useMe();
  const summary = useApi<Summary>('/summary');
  const projects = useList<ProjectProgress>('/summary/projects?status=active&limit=6&sortBy=updatedAt');
  const overdue = useList<Task>('/tasks?overdue=true&limit=5&sortBy=dueDate&sortOrder=asc');
  return (
    <>
      <PageHeader title={t.overview.hello(me.name)} />
      <div className="space-y-6">
        <div className="panel overflow-hidden">
          <QueryView query={summary}>
            {({ total, overdue, byStatus }) => (
              <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-6">
                <Count href="/tasks" label={t.overview.total} value={total} />
                <Count href="/tasks?overdue=true" label={t.overview.overdue} value={overdue} danger={overdue > 0} />
                {(['pending', 'in-progress', 'completed', 'cancelled'] as const).map((status) => (
                  <Count
                    key={status}
                    href={`/tasks?status=${status}`}
                    label={
                      <>
                        <StatusDot status={status} />
                        {t.taskStatus[status]}
                      </>
                    }
                    value={byStatus[status]}
                  />
                ))}
              </div>
            )}
          </QueryView>
        </div>
        <Panel title={t.overview.overdueTasks} action={<Link href="/tasks?overdue=true" className="link text-sm">{t.common.showAll}</Link>}>
          <QueryView query={overdue} empty={t.overview.noOverdue}>
            {(tasks) => <TaskList tasks={tasks} />}
          </QueryView>
        </Panel>
        <Panel title={t.overview.progress} action={<Link href="/projects" className="link text-sm">{t.common.showAll}</Link>}>
          <QueryView query={projects} empty={t.overview.noProjects}>
            {(items) => (
              <ul className="divide-y divide-line">
                {items.map(({ id, name, total, completed, overdue, progress }) => (
                  <li key={id} className="space-y-2 px-4 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <Link href={`/projects/${id}`} className="min-w-0 truncate font-medium hover:underline">
                        {name}
                      </Link>
                      <span className="text-sm tabular-nums">{formatPercent(progress)}</span>
                    </div>
                    <Progress value={progress} label={name} />
                    <p className="flex gap-3 text-xs text-muted">
                      <span>{t.overview.done(completed, total)}</span>
                      {overdue > 0 && <span className="text-danger">{t.overview.overdueCount(overdue)}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Panel>
      </div>
    </>
  );
}
