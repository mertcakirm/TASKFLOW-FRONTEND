'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TaskDialog, TaskList } from '@/components/tasks';
import { Button, FilterSelect, PageHeader, Pager, QueryView, SearchBox, Toolbar } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useFilters, useList, useMe } from '@/lib/queries';
import type { Project, Task } from '@/lib/types';
import { withQuery } from '@/lib/utils';

export default function TasksPage() {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [filters, setFilters] = useFilters();
  const { page, status, priority, projectId, assigneeId, tag, overdue, search, sortBy = 'createdAt' } = filters;
  const sortOrder = sortBy === 'dueDate' || sortBy === 'title' ? 'asc' : 'desc';
  const query = useList<Task>(
    withQuery('/tasks', { page, limit: 20, status, priority, projectId, assigneeId, tag, overdue, search, sortBy, sortOrder }),
  );
  // shortcut: filtrede ilk 100 proje görünür, aşılırsa aramalı seçici gerekir
  const projects = useList<Project>('/projects?limit=100&sortBy=name&sortOrder=asc');
  const projectNames = Object.fromEntries((projects.data?.data ?? []).map(({ id, name }) => [id, name]));
  const toggle = (label: string, active: boolean, patch: Record<string, string | undefined>) => (
    <Button variant={active ? 'primary' : 'secondary'} aria-pressed={active} onClick={() => setFilters(patch)}>
      {label}
    </Button>
  );
  return (
    <>
      <PageHeader title={t.nav.tasks} hint={t.tasks.hint}>
        {me.role === 'manager' && (
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            {t.tasks.new}
          </Button>
        )}
      </PageHeader>
      <Toolbar>
        <SearchBox label={t.common.search} value={search} onChange={(value) => setFilters({ search: value })} />
        <FilterSelect label={t.field.status} all={`${t.field.status}: ${t.common.all}`} value={status} options={t.taskStatus} onChange={(value) => setFilters({ status: value })} />
        <FilterSelect label={t.field.priority} all={`${t.field.priority}: ${t.common.all}`} value={priority} options={t.priority} onChange={(value) => setFilters({ priority: value })} />
        <FilterSelect label={t.field.project} all={`${t.field.project}: ${t.common.all}`} value={projectId} options={projectNames} onChange={(value) => setFilters({ projectId: value })} />
        <FilterSelect
          label={t.common.sort}
          value={sortBy}
          options={{ createdAt: t.field.createdAt, updatedAt: t.field.updatedAt, dueDate: t.field.dueDate, priority: t.field.priority, title: t.field.title }}
          onChange={(value) => setFilters({ sortBy: value })}
        />
        {toggle(t.tasks.mine, assigneeId === me.id, { assigneeId: assigneeId === me.id ? undefined : me.id })}
        {toggle(t.tasks.overdueOnly, overdue === 'true', { overdue: overdue === 'true' ? undefined : 'true' })}
        {tag && toggle(`${t.tasks.tagFilter}: ${tag} ✕`, true, { tag: undefined })}
      </Toolbar>
      <div className="panel overflow-hidden">
        <QueryView query={query} empty={t.tasks.empty}>
          {(tasks, pagination) => (
            <>
              <TaskList tasks={tasks} />
              <Pager pagination={pagination} onPage={(page) => setFilters({ page })} />
            </>
          )}
        </QueryView>
      </div>
      {creating && (
        <TaskDialog
          onClose={(saved) => {
            setCreating(false);
            if (saved) router.push(`/tasks/${saved.id}`);
          }}
        />
      )}
    </>
  );
}
