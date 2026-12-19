'use client';

import { ListTodo, Pencil, Plus, UserPlus, Users } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ProjectDialog, TransferButton } from '@/components/projects';
import { TaskDialog, TaskList } from '@/components/tasks';
import { Avatar, Button, ConfirmButton, Dialog, ErrorNote, FilterSelect, PageHeader, Pager, Panel, ProjectStatus, QueryView } from '@/components/ui';
import { UserPicker } from '@/components/user-picker';
import { useT } from '@/lib/i18n';
import { useApi, useList, useMe, useSend } from '@/lib/queries';
import type { MemberDetail, ProjectDetail, Task } from '@/lib/types';
import { withQuery } from '@/lib/utils';

function Member({ member, canRemove }: { member: MemberDetail; canRemove: boolean }) {
  const t = useT();
  const { projectId, userId, User } = member;
  const remove = useSend(() => [`/projects/${projectId}/members/${userId}`, { method: 'DELETE' }], {
    invalidates: [`/projects/${projectId}/members`],
    inline: true,
  });
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <Avatar name={User.name} />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{User.name}</p>
        <p className="truncate text-xs text-muted">{User.email}</p>
      </div>
      {canRemove && (
        <ConfirmButton variant="ghost" label={t.common.delete} title={t.projects.removeMember} message={t.projects.removeConfirm(User.name)} mutation={remove} />
      )}
    </li>
  );
}

function AddMember({ projectId, exclude, onClose }: { projectId: string; exclude: string[]; onClose: () => void }) {
  const t = useT();
  const add = useSend<string>((userId) => [`/projects/${projectId}/members`, { method: 'POST', body: { userId } }], {
    invalidates: [`/projects/${projectId}/members`],
    inline: true,
    onSuccess: onClose,
  });
  return (
    <Dialog title={t.projects.addMember} onClose={onClose}>
      <div className="space-y-4">
        <UserPicker label={t.common.search} value={null} exclude={exclude} onChange={(user) => user && add.mutate(user.id)} />
        <ErrorNote error={add.error} />
      </div>
    </Dialog>
  );
}

export default function ProjectPage() {
  const t = useT();
  const me = useMe();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [dialog, setDialog] = useState<'edit' | 'task' | 'member'>();
  const [filter, setFilter] = useState<{ page: number; status?: string }>({ page: 1 });
  const path = `/projects/${encodeURIComponent(id)}`;
  const query = useApi<ProjectDetail>(path);
  const members = useApi<MemberDetail[]>(`${path}/members`);
  const tasks = useList<Task>(withQuery('/tasks', { projectId: id, ...filter }));
  const remove = useSend(() => [path, { method: 'DELETE' }], {
    invalidates: ['/projects', '/tasks', '/summary'],
    inline: true,
    leaving: true,
    onSuccess: () => router.replace('/projects'),
  });
  const close = () => setDialog(undefined);

  return (
    <QueryView query={query}>
      {(project) => {
        const isOwner = me.role === 'manager' && project.ownerId === me.id;
        return (
          <>
            <PageHeader title={project.name}>
              {isOwner && (
                <>
                  <Button small onClick={() => setDialog('edit')}>
                    <Pencil aria-hidden className="size-3.5" />
                    {t.common.edit}
                  </Button>
                  <TransferButton project={project} onDone={() => router.replace('/projects')} />
                  <ConfirmButton label={t.common.delete} title={t.projects.delete} message={t.projects.deleteConfirm} mutation={remove} />
                </>
              )}
            </PageHeader>
            <div className="panel mb-6 space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                <ProjectStatus status={project.status} />
                <span className="flex items-center gap-2 text-muted">
                  {t.field.owner}:
                  <Avatar name={project.Owner.name} />
                  <span className="font-medium text-ink">{project.Owner.name}</span>
                </span>
              </div>
              <p className={`max-w-prose text-sm break-words whitespace-pre-wrap ${project.description ? '' : 'text-muted'}`}>
                {project.description || t.projects.noDescription}
              </p>
            </div>
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
              <Panel
                title={t.nav.tasks}
                icon={<ListTodo aria-hidden />}
                action={
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <FilterSelect label={t.field.status} all={t.common.all} value={filter.status} options={t.taskStatus} onChange={(status) => setFilter({ page: 1, status })} />
                    {isOwner && (
                      <Button variant="primary" onClick={() => setDialog('task')}>
                        <Plus aria-hidden className="size-4" />
                        {t.tasks.new}
                      </Button>
                    )}
                  </div>
                }
              >
                <QueryView query={tasks} empty={t.tasks.empty}>
                  {(items, pagination) => (
                    <>
                      <TaskList tasks={items} hideProject />
                      <Pager pagination={pagination} onPage={(page) => setFilter({ ...filter, page })} />
                    </>
                  )}
                </QueryView>
              </Panel>
              <Panel
                title={t.projects.members}
                icon={<Users aria-hidden />}
                action={
                  isOwner && (
                    <Button small onClick={() => setDialog('member')}>
                      <UserPlus aria-hidden className="size-3.5" />
                      {t.common.add}
                    </Button>
                  )
                }
              >
                <QueryView query={members} empty={t.projects.noMembers}>
                  {(items) => (
                    <ul className="divide-y divide-line">
                      {items.map((member) => (
                        <Member key={member.userId} member={member} canRemove={isOwner} />
                      ))}
                    </ul>
                  )}
                </QueryView>
              </Panel>
            </div>
            {dialog === 'edit' && <ProjectDialog project={project} onClose={close} />}
            {dialog === 'task' && <TaskDialog project={project} onClose={close} />}
            {dialog === 'member' && (
              <AddMember projectId={project.id} exclude={[project.ownerId, ...(members.data?.data ?? []).map(({ userId }) => userId)]} onClose={close} />
            )}
          </>
        );
      }}
    </QueryView>
  );
}
