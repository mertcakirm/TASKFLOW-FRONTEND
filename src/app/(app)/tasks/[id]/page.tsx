'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Comments, Files, History } from '@/components/task-activity';
import { Tags, TaskDialog, TaskStatus, useTaskRights } from '@/components/tasks';
import { Button, ConfirmButton, DueDate, PageHeader, Priority, QueryView } from '@/components/ui';
import { formatDateTime, formatDay } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useApi, useSend } from '@/lib/queries';
import type { Task } from '@/lib/types';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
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
                  {t.common.edit}
                </Button>
                <ConfirmButton label={t.common.delete} title={t.tasks.delete} message={t.tasks.deleteConfirm} mutation={remove} />
              </>
            )}
          </PageHeader>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="space-y-6">
              <p className={`text-sm leading-relaxed break-words whitespace-pre-wrap ${task.description ? '' : 'text-muted'}`}>
                {task.description || t.tasks.noDescription}
              </p>
              <Comments taskId={task.id} />
            </div>
            <div className="space-y-6">
              <dl className="panel grid grid-cols-2 gap-4 p-4">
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
                <Detail label={t.field.assignee}>{task.Assignee?.name ?? t.tasks.unassigned}</Detail>
                <Detail label={t.field.dueDate}>
                  {task.dueDate ? <DueDate task={task}>{formatDay(task.dueDate)}</DueDate> : t.tasks.noDue}
                </Detail>
                <Detail label={t.field.updatedAt}>{formatDateTime(task.updatedAt)}</Detail>
                {task.tags.length > 0 && (
                  <div className="col-span-2">
                    <Detail label={t.field.tags}>
                      <span className="flex flex-wrap gap-1">
                        <Tags tags={task.tags} />
                      </span>
                    </Detail>
                  </div>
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
