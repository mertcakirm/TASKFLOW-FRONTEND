'use client';

import { FolderKanban, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ProjectDialog } from '@/components/projects';
import { Button, FilterSelect, PageHeader, Pager, Progress, ProjectStatus, QueryView, SearchBox, Toolbar } from '@/components/ui';
import { formatDateTime, formatPercent } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useFilters, useList, useMe } from '@/lib/queries';
import type { Project, ProjectProgress } from '@/lib/types';
import { withQuery } from '@/lib/utils';

export default function ProjectsPage() {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [{ page, status, search, sortBy = 'createdAt' }, setFilters] = useFilters();
  const params = { page, limit: 12, status, search, sortBy, sortOrder: sortBy === 'name' ? 'asc' : 'desc' };
  const query = useList<Project>(withQuery('/projects', params));
  // Aynı süzgeçle aynı projelerin ilerlemesi; gecikse de kartlar beklemez
  const progress = useList<ProjectProgress>(withQuery('/summary/projects', params));
  const progressOf = new Map((progress.data?.data ?? []).map((item) => [item.id, item]));
  return (
    <>
      <PageHeader title={t.nav.projects} hint={t.projects.hint}>
        {me.role === 'manager' && (
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            {t.projects.new}
          </Button>
        )}
      </PageHeader>
      <Toolbar>
        <SearchBox label={t.common.search} value={search} onChange={(value) => setFilters({ search: value })} />
        <FilterSelect label={t.field.status} all={`${t.field.status}: ${t.common.all}`} value={status} options={t.projectStatus} onChange={(value) => setFilters({ status: value })} />
        <FilterSelect
          label={t.common.sort}
          value={sortBy}
          options={{ createdAt: t.field.createdAt, updatedAt: t.field.updatedAt, name: t.field.name }}
          onChange={(value) => setFilters({ sortBy: value })}
        />
      </Toolbar>
      <QueryView query={query} empty={t.projects.empty}>
        {(projects, pagination) => (
          <div className="space-y-4">
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {projects.map(({ id, name, description, status, updatedAt }) => {
                const item = progressOf.get(id);
                return (
                  <li key={id}>
                    <Link href={`/projects/${id}`} className="panel flex h-full flex-col gap-4 p-5 hover:border-accent/50">
                      <span className="flex items-start justify-between gap-3">
                        <span className="tint flex size-10 items-center justify-center rounded-xl text-accent">
                          <FolderKanban aria-hidden className="size-5" />
                        </span>
                        <ProjectStatus status={status} />
                      </span>
                      <span className="flex-1 space-y-1">
                        <span className="block font-semibold break-words">{name}</span>
                        <span className="line-clamp-2 text-sm text-muted">{description || t.projects.noDescription}</span>
                      </span>
                      <span className="space-y-2">
                        <span className="flex min-h-4 justify-between gap-3 text-xs text-muted">
                          {item && (
                            <>
                              <span>{t.overview.done(item.completed, item.total)}</span>
                              <span className="font-semibold text-ink tabular-nums">{formatPercent(item.progress)}</span>
                            </>
                          )}
                        </span>
                        <Progress value={item?.progress ?? 0} label={name} />
                      </span>
                      <span className="flex justify-between gap-3 text-xs text-muted">
                        {formatDateTime(updatedAt)}
                        {item && item.overdue > 0 && <span className="font-semibold text-danger">{t.overview.overdueCount(item.overdue)}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Pager pagination={pagination} onPage={(page) => setFilters({ page })} />
          </div>
        )}
      </QueryView>
      {creating && (
        <ProjectDialog
          onClose={(saved) => {
            setCreating(false);
            if (saved) router.push(`/projects/${saved.id}`);
          }}
        />
      )}
    </>
  );
}
