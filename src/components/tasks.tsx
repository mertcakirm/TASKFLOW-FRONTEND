'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { errorText, fieldErrors, formatDay } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useList, useMe, useSend } from '@/lib/queries';
import type { Project, Task } from '@/lib/types';
import { parseTags, withQuery } from '@/lib/utils';
import { ConflictNote, useRecordForm } from './record-form';
import { Avatar, Button, Dialog, DueDate, ErrorNote, Field, Priority, TaskStatusPill } from './ui';
import { UserPicker, type Picked } from './user-picker';

export const useTaskRights = () => {
  const me = useMe();
  return (task: Task) => {
    const isOwner = me.role === 'manager' && task.Project.ownerId === me.id;
    return { me, isOwner, canChangeStatus: isOwner || task.assigneeId === me.id };
  };
};

export function TaskStatus({ task }: { task: Task }) {
  const t = useT();
  const { canChangeStatus } = useTaskRights()(task);
  const update = useSend<Task['status'], Task>(
    (status) => [`/tasks/${task.id}`, { method: 'PATCH', body: { version: task.version, status } }],
    { invalidates: ['/tasks', '/summary'] },
  );
  const client = useQueryClient();
  // Çakışmada kullanıcı güncel hali görsün diye liste tazelenir; istek kendiliğinden tekrarlanmaz
  const refresh = () => client.invalidateQueries({ queryKey: ['tasks'] });
  return (
    <TaskStatusPill
      status={update.isPending ? update.variables : task.status}
      label={`${t.field.status}: ${task.title}`}
      disabled={update.isPending}
      onChange={canChangeStatus ? (status) => update.mutate(status, { onError: refresh }) : undefined}
    />
  );
}

export function Tags({ tags }: { tags: string[] }) {
  return tags.map((tag) => (
    <Link key={tag} href={withQuery('/tasks', { tag })} className="rounded-full bg-sunken px-2 py-0.5 text-xs font-medium text-muted hover:text-ink">
      #{tag}
    </Link>
  ));
}

// Geniş alanda sütunlu tablo, dar alanda alt alta satırlar; ölçü ekran değil listenin kendi genişliğidir
const columns = '@3xl:grid-cols-[minmax(0,1fr)_10rem_6rem_8rem_9.5rem]';

export function TaskList({ tasks, hideProject }: { tasks: Task[]; hideProject?: boolean }) {
  const t = useT();
  return (
    <div className="@container">
      <div aria-hidden className={`hidden gap-4 border-b border-line px-5 py-2.5 text-xs font-semibold text-muted @3xl:grid ${columns}`}>
        <span>{t.field.title}</span>
        <span>{t.field.assignee}</span>
        <span>{t.field.priority}</span>
        <span>{t.field.dueDate}</span>
        <span>{t.field.status}</span>
      </div>
      <ul className="divide-y divide-line">
        {tasks.map((task) => (
          <li key={task.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-5 py-3.5 hover:bg-sunken ${columns}`}>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Link href={`/tasks/${task.id}`} className="min-w-0 text-sm font-semibold break-words hover:text-accent">
                  {task.title}
                </Link>
                <Tags tags={task.tags} />
              </div>
              {!hideProject && <p className="truncate text-xs text-muted">{task.Project.name}</p>}
            </div>
            <div className="@3xl:order-last">
              <TaskStatus task={task} />
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs @3xl:contents">
              {task.Assignee ? (
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  <Avatar name={task.Assignee.name} />
                  <span className="truncate">{task.Assignee.name}</span>
                </span>
              ) : (
                <span className="text-muted">{t.tasks.unassigned}</span>
              )}
              <Priority priority={task.priority} />
              {task.dueDate ? <DueDate task={task}>{formatDay(task.dueDate)}</DueDate> : <span className="text-muted">{t.tasks.noDue}</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Form = {
  title: string;
  description: string;
  projectId: string;
  status: Task['status'];
  priority: Task['priority'];
  assigneeId: Picked | null;
  dueDate: string;
  tags: string;
};

export function TaskDialog({ task, project, onClose }: { task?: Task; project?: Pick<Project, 'id' | 'name'>; onClose: (saved?: Task) => void }) {
  const t = useT();
  const me = useMe();
  const { form, set, mutation, conflicts } = useRecordForm<Task, Form>({
    collection: '/tasks',
    record: task,
    initial: { title: '', description: '', projectId: project?.id ?? '', status: 'pending', priority: 'medium', assigneeId: null, dueDate: '', tags: '' },
    toForm: ({ title, description, projectId, status, priority, Assignee, dueDate, tags }) => ({
      title,
      description: description ?? '',
      projectId,
      status,
      priority,
      assigneeId: Assignee && { id: Assignee.id, name: Assignee.name },
      dueDate: dueDate ?? '',
      tags: tags.join(', '),
    }),
    toBody: ({ description, assigneeId, dueDate, tags, ...rest }) => ({
      ...rest,
      ...(description !== undefined && { description: description || null }),
      ...(assigneeId !== undefined && { assigneeId: assigneeId?.id ?? null }),
      ...(dueDate !== undefined && { dueDate: dueDate || null }),
      ...(tags !== undefined && { tags: parseTags(tags) }),
    }),
    onDone: onClose,
  });
  // shortcut: ilk 100 proje listelenir, daha çok projesi olan yönetici çıkarsa aramalı seçici gerekir
  const projects = useList<Project>(withQuery('/projects', { ownerId: me.id, limit: 100, sortBy: 'name', sortOrder: 'asc' }));
  const known = project ?? task?.Project;
  const options = projects.data?.data ?? [];
  const errors = fieldErrors(mutation.error);

  return (
    <Dialog title={task ? t.tasks.edit : t.tasks.new} onClose={() => onClose()}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        <ConflictNote conflicts={conflicts} />
        <Field label={t.field.title} error={errors.title}>
          <input className="input" required maxLength={255} autoFocus value={form.title} onChange={(event) => set('title', event.target.value)} />
        </Field>
        <Field
          label={t.field.project}
          error={errors.projectId ?? (projects.error ? errorText(projects.error) : undefined)}
          hint={projects.data && !known && options.length === 0 ? t.tasks.noOwnedProjects : undefined}
        >
          <select className="input" required value={form.projectId} onChange={(event) => set('projectId', event.target.value)}>
            <option value="" disabled>
              {t.tasks.chooseProject}
            </option>
            {known && !options.some(({ id }) => id === known.id) && <option value={known.id}>{known.name}</option>}
            {options.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.field.description} error={errors.description}>
          <textarea className="input" rows={4} maxLength={10000} value={form.description} onChange={(event) => set('description', event.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label={t.field.status} error={errors.status}>
            <select className="input" value={form.status} onChange={(event) => set('status', event.target.value as Form['status'])}>
              {Object.entries(t.taskStatus).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.field.priority} error={errors.priority}>
            <select className="input" value={form.priority} onChange={(event) => set('priority', event.target.value as Form['priority'])}>
              {Object.entries(t.priority).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.field.dueDate} error={errors.dueDate}>
            <input type="date" className="input" value={form.dueDate} onChange={(event) => set('dueDate', event.target.value)} />
          </Field>
        </div>
        <UserPicker label={t.field.assignee} value={form.assigneeId} onChange={(user) => set('assigneeId', user)} />
        <Field label={t.field.tags} hint={t.tasks.tagsHint} error={errors.tags}>
          <input className="input" value={form.tags} onChange={(event) => set('tags', event.target.value)} />
        </Field>
        <ErrorNote error={mutation.error} />
        <div className="flex justify-end gap-2">
          <Button onClick={() => onClose()}>{t.common.cancel}</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {t.common.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
