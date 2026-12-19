'use client';

import { Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { readForm } from '@/components/auth';
import { Button, ConfirmButton, CopyButton, ErrorNote, Field, PageHeader, Pager, Panel, QueryView } from '@/components/ui';
import { fieldErrors, formatDateTime } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useList, useSend } from '@/lib/queries';
import type { CreatedInvitation, Invitation } from '@/lib/types';
import { withQuery } from '@/lib/utils';

function InvitationRow({ invitation }: { invitation: Invitation }) {
  const t = useT();
  const { id, email, role, expiresAt } = invitation;
  const cancel = useSend(() => [`/invitations/${id}`, { method: 'DELETE' }], { invalidates: ['/invitations'], inline: true });
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
      <div className="min-w-0">
        <p className="truncate font-medium">{email}</p>
        <p className="text-xs text-muted">
          {t.role[role]} · {t.invitations.expires(formatDateTime(expiresAt))}
        </p>
      </div>
      <ConfirmButton label={t.invitations.cancel} message={t.invitations.cancelConfirm(email)} mutation={cancel} />
    </li>
  );
}

export default function InvitationsPage() {
  const t = useT();
  const [page, setPage] = useState(1);
  const query = useList<Invitation>(withQuery('/invitations', { page }));
  const invite = useSend<{ email: string; role: string }, CreatedInvitation>((body) => ['/invitations', { method: 'POST', body }], {
    invalidates: ['/invitations'],
    inline: true,
  });
  const created = invite.data;
  const link = created?.token && `${window.location.origin}/register?token=${encodeURIComponent(created.token)}`;
  return (
    <>
      <PageHeader title={t.nav.invitations} hint={t.invitations.hint} />
      <div className="space-y-6">
        <form className="panel space-y-4 p-5" onSubmit={(event) => invite.mutate(readForm<'email' | 'role'>(event))}>
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
            <Field label={t.field.email} error={fieldErrors(invite.error).email}>
              <input name="email" type="email" className="input" required maxLength={255} autoComplete="off" />
            </Field>
            <Field label={t.field.role}>
              <select name="role" className="input" defaultValue="user">
                <option value="user">{t.role.user}</option>
                <option value="manager">{t.role.manager}</option>
              </select>
            </Field>
            <Button type="submit" variant="primary" disabled={invite.isPending}>
              <Send aria-hidden className="size-4" />
              {t.invitations.new}
            </Button>
          </div>
          <ErrorNote error={invite.error} />
          {created && (
            <div role="status" className="space-y-2 text-sm">
              <p>{link ? t.invitations.link(created.email) : t.invitations.mailed(created.email)}</p>
              {link && (
                <div className="flex items-center gap-2">
                  <input readOnly aria-label={t.nav.invitations} className="input font-mono" value={link} onFocus={(event) => event.target.select()} />
                  <CopyButton key={link} text={link} />
                </div>
              )}
            </div>
          )}
        </form>
        <Panel title={t.invitations.pending} icon={<Mail aria-hidden />}>
          <QueryView query={query} empty={t.invitations.empty}>
            {(invitations, pagination) => (
              <>
                <ul className="divide-y divide-line">
                  {invitations.map((invitation) => (
                    <InvitationRow key={invitation.id} invitation={invitation} />
                  ))}
                </ul>
                <Pager pagination={pagination} onPage={setPage} />
              </>
            )}
          </QueryView>
        </Panel>
      </div>
    </>
  );
}
