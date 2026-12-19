'use client';

import { FolderKanban, ListTodo, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button, PageHeader, Pager, Panel, QueryView } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useList, useSend } from '@/lib/queries';
import { showToast } from '@/lib/toast';
import type { Project, Task } from '@/lib/types';
import { withQuery } from '@/lib/utils';

function Item({ path, name, note, deletedAt }: { path: string; name: string; note?: string; deletedAt: string | null }) {
  const t = useT();
  const restore = useSend(() => [`${path}/restore`, { method: 'POST' }], {
    invalidates: ['/projects', '/tasks', '/summary'],
    onSuccess: () => showToast(t.trash.restored),
  });
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3.5">
      <div className="min-w-0">
        <p className="font-medium break-words">{name}</p>
        <p className="text-xs text-muted">
          {note && `${note} · `}
          {deletedAt && t.trash.deletedAt(formatDateTime(deletedAt))}
        </p>
      </div>
      <Button small disabled={restore.isPending} onClick={() => restore.mutate()}>
        <RotateCcw aria-hidden className="size-3.5" />
        {t.common.restore}
      </Button>
    </li>
  );
}

function Deleted({ kind }: { kind: 'projects' | 'tasks' }) {
  const t = useT();
  const [page, setPage] = useState(1);
  const query = useList<Project | Task>(withQuery(`/${kind}`, { deleted: true, page, sortBy: 'updatedAt' }));
  return (
    <Panel title={t.nav[kind]} icon={kind === 'projects' ? <FolderKanban aria-hidden /> : <ListTodo aria-hidden />}>
      <QueryView query={query} empty={t.trash.empty}>
        {(items, pagination) => (
          <>
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <Item
                  key={item.id}
                  path={`/${kind}/${item.id}`}
                  name={'title' in item ? item.title : item.name}
                  note={'Project' in item ? item.Project?.name : undefined}
                  deletedAt={item.deletedAt}
                />
              ))}
            </ul>
            <Pager pagination={pagination} onPage={setPage} />
          </>
        )}
      </QueryView>
    </Panel>
  );
}

export default function TrashPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t.nav.trash} hint={`${t.trash.hint} ${t.trash.taskHint}`} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <Deleted kind="projects" />
        <Deleted kind="tasks" />
      </div>
    </>
  );
}
