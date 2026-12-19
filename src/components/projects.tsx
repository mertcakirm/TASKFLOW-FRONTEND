'use client';

import { useState } from 'react';
import { fieldErrors } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSend } from '@/lib/queries';
import { showToast } from '@/lib/toast';
import type { Project } from '@/lib/types';
import { ConflictNote, useRecordForm } from './record-form';
import { Button, Dialog, ErrorNote, Field } from './ui';
import { UserPicker, type Picked } from './user-picker';

type Form = Pick<Project, 'name' | 'status'> & { description: string };

export function ProjectDialog({ project, onClose }: { project?: Project; onClose: (saved?: Project) => void }) {
  const t = useT();
  const { form, set, mutation, conflicts } = useRecordForm<Project, Form>({
    collection: '/projects',
    record: project,
    initial: { name: '', description: '', status: 'active' },
    toForm: ({ name, description, status }) => ({ name, description: description ?? '', status }),
    toBody: ({ description, ...rest }) => ({ ...rest, ...(description !== undefined && { description: description || null }) }),
    onDone: onClose,
  });
  const errors = fieldErrors(mutation.error);
  return (
    <Dialog title={project ? t.projects.edit : t.projects.new} onClose={() => onClose()}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
      >
        <ConflictNote conflicts={conflicts} />
        <Field label={t.field.name} error={errors.name}>
          <input className="input" required maxLength={255} autoFocus value={form.name} onChange={(event) => set('name', event.target.value)} />
        </Field>
        <Field label={t.field.description} error={errors.description}>
          <textarea className="input" rows={4} maxLength={10000} value={form.description} onChange={(event) => set('description', event.target.value)} />
        </Field>
        <Field label={t.field.status} error={errors.status}>
          <select className="input" value={form.status} onChange={(event) => set('status', event.target.value as Form['status'])}>
            {Object.entries(t.projectStatus).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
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

export function TransferButton({ project, onDone }: { project: Pick<Project, 'id' | 'name'> & { ownerId?: string }; onDone?: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState<Picked | null>(null);
  const transfer = useSend<string>((ownerId) => [`/projects/${project.id}/transfer`, { method: 'POST', body: { ownerId } }], {
    invalidates: ['/projects', '/tasks', '/summary'],
    inline: true,
    leaving: true,
    onSuccess: () => {
      setOpen(false);
      showToast(t.projects.transferred);
      onDone?.();
    },
  });
  return (
    <>
      <Button small onClick={() => setOpen(true)}>
        {t.projects.transfer}
      </Button>
      {open && (
        <Dialog title={`${t.projects.transfer}: ${project.name}`} onClose={() => setOpen(false)}>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (owner) transfer.mutate(owner.id);
            }}
          >
            <p className="text-sm text-muted">{t.projects.transferHint}</p>
            <UserPicker label={t.projects.newOwner} role="manager" value={owner} exclude={project.ownerId ? [project.ownerId] : []} onChange={setOwner} />
            <ErrorNote error={transfer.error} />
            <div className="flex justify-end gap-2">
              <Button onClick={() => setOpen(false)}>{t.common.cancel}</Button>
              <Button type="submit" variant="primary" disabled={!owner || transfer.isPending}>
                {t.projects.transfer}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
