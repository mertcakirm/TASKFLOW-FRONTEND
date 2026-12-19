'use client';

import { AlignLeft, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Comments, Files, History } from '@/components/task-activity';
import { Tags, TaskDialog, TaskStatus, useTaskRights } from '@/components/tasks';
import { Avatar, Button, ConfirmButton, DueDate, PageHeader, Panel, Priority, QueryView } from '@/components/ui';
import { formatDateTime, formatDay } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useApi, useSend } from '@/lib/queries';
import type { Task } from '@/lib/types';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-3 text-sm">
      <dt className="w-28 shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 font-medium break-words">{children}</dd>
    </div>
  );
}

export default function TaskPage() {
  const t = useT();
  const router = useRouter();
  const rights = useTaskRights();
  const { id } = useParams<{ id: string }>();
  const [editing, setEditing] = useState(false);
  const path = `/tasks/${encodeURIComponent(id)}`;
  const query = useApi<Task>(path);
  const remove = useSend(() => [path, { method: 'DELETE' }], {
    invalidates: ['/tasks', '/summary'],
    inline: true,
    leaving: true,
    onSuccess: () => router.replace('/tasks'),
  });
  return (
    <QueryView query={query}>
      {(task) => (
        <>
          <PageHeader title={task.title}>
            {rights(task).isOwner && (
              <>
                <Button small onClick={() => setEditing(true)}>
                  <Pencil aria-hidden className="size-3.5" />
                  {t.common.edit}
                </Button>
                <ConfirmButton label={t.common.delete} title={t.tasks.delete} message={t.tasks.deleteConfirm} mutation={remove} />
              </>
            )}
          </PageHeader>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
            <div className="space-y-6">
              <Panel title={t.field.description} icon={<AlignLeft aria-hidden />}>
                <p className={`p-5 text-sm leading-relaxed break-words whitespace-pre-wrap ${task.description ? '' : 'text-muted'}`}>
                  {task.description || t.tasks.noDescription}
                </p>
              </Panel>
              <Comments taskId={task.id} />
            </div>
            <div className="space-y-6">
              <dl className="panel space-y-1 p-5">
                <Detail label={t.field.status}>
                  <TaskStatus task={task} />
                </Detail>
                <Detail label={t.field.priority}>
                  <Priority priority={task.priority} />
                </Detail>
                <Detail label={t.field.project}>
                  <Link href={`/projects/${task.projectId}`} className="link">
                    {task.Project.name}
                  </Link>
                </Detail>
                <Detail label={t.field.assignee}>
                  {task.Assignee ? (
                    <span className="flex items-center gap-2">
                      <Avatar name={task.Assignee.name} />
                      {task.Assignee.name}
                    </span>
                  ) : (
                    t.tasks.unassigned
                  )}
                </Detail>
                <Detail label={t.field.dueDate}>
                  {task.dueDate ? <DueDate task={task}>{formatDay(task.dueDate)}</DueDate> : t.tasks.noDue}
                </Detail>
                <Detail label={t.field.updatedAt}>{formatDateTime(task.updatedAt)}</Detail>
                {task.tags.length > 0 && (
                    <Detail label={t.field.tags}>
                      <span className="flex flex-wrap gap-1">
                        <Tags tags={task.tags} />
                      </span>
                    </Detail>
                )}
              </dl>
              <Files task={task} />
              <History task={task} />
            </div>
          </div>
          {editing && <TaskDialog task={task} onClose={() => setEditing(false)} />}
        </>
      )}
    </QueryView>
  );
}
