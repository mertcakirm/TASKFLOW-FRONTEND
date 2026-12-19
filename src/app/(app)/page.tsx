'use client';

import { ChartNoAxesColumn, CircleAlert, CircleCheck, FolderKanban, ListTodo, LoaderCircle, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { TaskList } from '@/components/tasks';
import { PageHeader, Panel, Progress, QueryView } from '@/components/ui';
import { formatPercent, formatToday } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useApi, useList, useMe } from '@/lib/queries';
import type { ProjectProgress, Summary, Task } from '@/lib/types';

function Stat({ href, label, value, tone, Icon }: { href: string; label: string; value: number; tone: string; Icon: LucideIcon }) {
  return (
    <Link href={href} className="panel flex items-center gap-4 p-4 hover:border-accent/50 sm:p-5">
      <span className={`tint flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon aria-hidden className="size-5.5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl leading-tight font-bold sm:text-3xl">{value}</span>
        <span className="block text-xs font-medium text-muted sm:text-sm">{label}</span>
      </span>
    </Link>
  );
}

const statuses = ['pending', 'in-progress', 'completed', 'cancelled'] as const;

function Distribution({ byStatus, total }: Pick<Summary, 'byStatus' | 'total'>) {
  const t = useT();
  return (
    <div className="space-y-4 p-5">
      {/* Sayılar hemen altındaki listede yazdığı için çubuk ekran okuyucudan gizlidir */}
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {statuses.map(
          (status) =>
            byStatus[status] > 0 && (
              <span key={status} title={`${t.taskStatus[status]}: ${byStatus[status]}`} style={{ flexGrow: byStatus[status], background: `var(--fill-${status})` }} />
            ),
        )}
      </div>
      <ul className="-mx-2">
        {statuses.map((status) => (
          <li key={status}>
            <Link href={`/tasks?status=${status}`} className="flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-sunken">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: `var(--fill-${status})` }} />
              <span className="flex-1">{t.taskStatus[status]}</span>
              <span className="font-semibold tabular-nums">{byStatus[status]}</span>
              <span className="w-11 text-right text-xs text-muted tabular-nums">{formatPercent(total ? (byStatus[status] / total) * 100 : 0)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
      <PageHeader title={t.overview.hello(me.name.split(' ')[0])} hint={formatToday()} />
      <div className="space-y-6">
        <QueryView query={summary}>
          {({ total, overdue, byStatus }) => (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <Stat href="/tasks" label={t.overview.total} value={total} tone="text-accent" Icon={ListTodo} />
              <Stat href="/tasks?status=in-progress" label={t.taskStatus['in-progress']} value={byStatus['in-progress']} tone="text-info" Icon={LoaderCircle} />
              <Stat href="/tasks?status=completed" label={t.taskStatus.completed} value={byStatus.completed} tone="text-ok" Icon={CircleCheck} />
              <Stat href="/tasks?overdue=true" label={t.overview.overdue} value={overdue} tone={overdue ? 'text-danger' : 'text-muted'} Icon={CircleAlert} />
            </div>
          )}
        </QueryView>
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <Panel
            title={t.overview.overdueTasks}
            icon={<CircleAlert aria-hidden />}
            action={
              <Link href="/tasks?overdue=true" className="link text-sm">
                {t.common.showAll}
              </Link>
            }
          >
            <QueryView query={overdue} empty={t.overview.noOverdue}>
              {(tasks) => <TaskList tasks={tasks} />}
            </QueryView>
          </Panel>
          <div className="space-y-6">
            <Panel title={t.overview.distribution} icon={<ChartNoAxesColumn aria-hidden />}>
              <QueryView query={summary}>
                {(data) => (data.total ? <Distribution {...data} /> : <p className="p-5 text-sm text-muted">{t.overview.noTasks}</p>)}
              </QueryView>
            </Panel>
            <Panel
              title={t.overview.progress}
              icon={<FolderKanban aria-hidden />}
              action={
                <Link href="/projects" className="link text-sm">
                  {t.common.showAll}
                </Link>
              }
            >
              <QueryView query={projects} empty={t.overview.noProjects}>
                {(items) => (
                  <ul className="space-y-1 p-3">
                    {items.map(({ id, name, total, completed, progress }) => (
                      <li key={id}>
                        <Link href={`/projects/${id}`} className="block space-y-2 rounded-xl p-2 hover:bg-sunken">
                          <span className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate font-semibold">{name}</span>
                            <span className="font-semibold tabular-nums">{formatPercent(progress)}</span>
                          </span>
                          <Progress value={progress} label={name} />
                          <span className="block text-xs text-muted">{t.overview.done(completed, total)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </QueryView>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
