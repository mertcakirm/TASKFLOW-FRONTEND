'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ProjectDialog } from '@/components/projects';
import { Button, FilterSelect, PageHeader, Pager, ProjectStatus, QueryView, SearchBox } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useFilters, useList, useMe } from '@/lib/queries';
import type { Project } from '@/lib/types';
import { withQuery } from '@/lib/utils';

export default function ProjectsPage() {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [{ page, status, search, sortBy = 'createdAt' }, setFilters] = useFilters();
  const query = useList<Project>(withQuery('/projects', { page, status, search, sortBy, sortOrder: sortBy === 'name' ? 'asc' : 'desc' }));
  return (
    <>
      <PageHeader title={t.nav.projects}>
        {me.role === 'manager' && (
          <Button variant="primary" onClick={() => setCreating(true)}>
            {t.projects.new}
          </Button>
        )}
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox label={t.common.search} value={search} onChange={(value) => setFilters({ search: value })} />
        <FilterSelect label={t.field.status} all={`${t.field.status}: ${t.common.all}`} value={status} options={t.projectStatus} onChange={(value) => setFilters({ status: value })} />
        <FilterSelect
          label={t.common.sort}
          value={sortBy}
          options={{ createdAt: t.field.createdAt, updatedAt: t.field.updatedAt, name: t.field.name }}
          onChange={(value) => setFilters({ sortBy: value })}
        />
      </div>
      <div className="panel">
        <QueryView query={query} empty={t.projects.empty}>
          {(projects, pagination) => (
            <>
              <ul className="divide-y divide-line">
                {projects.map(({ id, name, description, status, updatedAt }) => (
                  <li key={id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <Link href={`/projects/${id}`} className="font-medium break-words hover:underline">
                        {name}
                      </Link>
                      {description && <p className="line-clamp-1 text-sm text-muted">{description}</p>}
                    </div>
                    <span className="text-xs text-muted">{formatDateTime(updatedAt)}</span>
                    <span className="sm:w-32">
                      <ProjectStatus status={status} />
                    </span>
                  </li>
                ))}
              </ul>
              <Pager pagination={pagination} onPage={(page) => setFilters({ page })} />
            </>
          )}
        </QueryView>
      </div>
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
