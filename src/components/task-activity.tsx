'use client';

import { Download, FileText, History as HistoryIcon, MessageSquare, Paperclip, Send, Upload } from 'lucide-react';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiBlob } from '@/lib/api';
import { formatDateTime, formatSize, formatValue } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useApi, useList, useMe, useSend } from '@/lib/queries';
import { showToast } from '@/lib/toast';
import type { Attachment, CommentDetail, HistoryEntry, Task } from '@/lib/types';
import { withQuery } from '@/lib/utils';
import { useTaskRights } from './tasks';
import { Avatar, Button, ConfirmButton, ErrorNote, Pager, Panel, QueryView } from './ui';

const MAX_FILE = 10 * 1024 * 1024;

function CommentItem({ comment }: { comment: CommentDetail }) {
  const t = useT();
  const me = useMe();
  const path = `/tasks/${comment.taskId}/comments`;
  const remove = useSend(() => [`${path}/${comment.id}`, { method: 'DELETE' }], { invalidates: [path], inline: true });
  return (
    <li className="flex gap-3 px-5 py-4">
      <Avatar name={comment.User?.name ?? '?'} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <p className="text-xs text-muted">
            <span className="text-sm font-semibold text-ink">{comment.User?.name ?? t.common.deletedUser}</span> · {formatDateTime(comment.createdAt)}
          </p>
          {comment.userId === me.id && (
            <ConfirmButton variant="ghost" label={t.common.delete} title={t.comments.delete} message={t.comments.deleteConfirm} mutation={remove} />
          )}
        </div>
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{comment.body}</p>
      </div>
    </li>
  );
}

export function Comments({ taskId }: { taskId: string }) {
  const t = useT();
  const [page, setPage] = useState(1);
  const [body, setBody] = useState('');
  const path = `/tasks/${taskId}/comments`;
  const query = useList<CommentDetail>(withQuery(path, { page }));
  const add = useSend<string>((text) => [path, { method: 'POST', body: { body: text } }], {
    invalidates: [path],
    inline: true,
    onSuccess: () => {
      setBody('');
      setPage(1);
    },
  });
  return (
    <Panel title={t.comments.title} icon={<MessageSquare aria-hidden />}>
      <form
        className="space-y-3 border-b border-line p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (body.trim()) add.mutate(body.trim());
        }}
      >
        <textarea aria-label={t.comments.placeholder} placeholder={t.comments.placeholder} className="input" rows={3} maxLength={10000} value={body} onChange={(event) => setBody(event.target.value)} />
        <ErrorNote error={add.error} />
        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={!body.trim() || add.isPending}>
            <Send aria-hidden className="size-4" />
            {t.comments.send}
          </Button>
        </div>
      </form>
      <QueryView query={query} empty={t.comments.empty}>
        {(comments, pagination) => (
          <>
            <ul className="divide-y divide-line">
              {comments.map((comment) => (
                <CommentItem key={comment.id} comment={comment} />
              ))}
            </ul>
            <Pager pagination={pagination} onPage={setPage} />
          </>
        )}
      </QueryView>
    </Panel>
  );
}

function FileItem({ file, canDelete }: { file: Attachment; canDelete: boolean }) {
  const t = useT();
  const path = `/tasks/${file.taskId}/attachments/${file.id}`;
  const remove = useSend(() => [path, { method: 'DELETE' }], {
    invalidates: [`/tasks/${file.taskId}/attachments`, `/tasks/${file.taskId}/history`],
    inline: true,
  });
  const download = useMutation({
    mutationFn: async () => {
      const url = URL.createObjectURL(await apiBlob(path));
      Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
      URL.revokeObjectURL(url);
    },
  });
  return (
    <li className="space-y-2.5 px-5 py-4 text-sm">
      <div className="flex items-center gap-3">
        <span className="tint flex size-9 shrink-0 items-center justify-center rounded-xl text-accent">
          <FileText aria-hidden className="size-4.5" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold break-all">{file.name}</p>
          <p className="text-xs text-muted">
            {formatSize(file.size)} · {file.User?.name ?? t.common.deletedUser}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button small disabled={download.isPending} onClick={() => download.mutate()}>
          <Download aria-hidden className="size-3.5" />
          {t.files.download}
        </Button>
        {canDelete && (
          <ConfirmButton variant="ghost" label={t.common.delete} title={t.files.delete} message={t.files.deleteConfirm(file.name)} mutation={remove} />
        )}
      </div>
    </li>
  );
}

export function Files({ task }: { task: Task }) {
  const t = useT();
  const { me, isOwner } = useTaskRights()(task);
  const path = `/tasks/${task.id}/attachments`;
  const query = useApi<Attachment[]>(path);
  const upload = useSend<File>((file) => [withQuery(path, { name: file.name }), { method: 'POST', file }], {
    invalidates: [path, `/tasks/${task.id}/history`],
  });
  return (
    <Panel title={t.files.title} icon={<Paperclip aria-hidden />}>
      <div className="space-y-2 border-b border-line p-5">
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-muted/60 px-4 text-sm font-semibold hover:border-accent hover:text-accent focus-within:outline-2 focus-within:outline-accent">
          <Upload aria-hidden className="size-4" />
          {upload.isPending ? t.files.uploading : t.files.upload}
          <input
            type="file"
            className="sr-only"
            disabled={upload.isPending}
            onChange={({ target }) => {
              const file = target.files?.[0];
              // Aynı dosya yeniden seçilebilsin
              target.value = '';
              if (!file) return;
              if (file.size > MAX_FILE) showToast(t.files.tooLarge, true);
              else upload.mutate(file);
            }}
          />
        </label>
        <p className="text-xs text-muted">{t.files.limit}</p>
      </div>
      <QueryView query={query} empty={t.files.empty}>
        {(files) => (
          <ul className="divide-y divide-line">
            {files.map((file) => (
              <FileItem key={file.id} file={file} canDelete={isOwner || file.userId === me.id} />
            ))}
          </ul>
        )}
      </QueryView>
    </Panel>
  );
}

export function History({ task }: { task: Task }) {
  const t = useT();
  const me = useMe();
  const [page, setPage] = useState(1);
  const query = useList<HistoryEntry>(withQuery(`/tasks/${task.id}/history`, { page }));
  return (
    <Panel title={t.history.title} icon={<HistoryIcon aria-hidden />}>
      <QueryView query={query} empty={t.history.empty}>
        {(entries, pagination) => {
          // Sunucu atanan kişi ve proje için yalnızca id verir; ekranda bilinenler ada çevrilir
          const names = {
            [me.id]: me.name,
            [task.Project.id]: task.Project.name,
            ...(task.Assignee && { [task.Assignee.id]: task.Assignee.name }),
            ...Object.fromEntries(entries.flatMap(({ User }) => (User ? [[User.id, User.name]] : []))),
          };
          return (
            <>
              <ol className="divide-y divide-line">
                {entries.map(({ id, User, action, changes, createdAt }) => (
                  <li key={id} className="space-y-1 px-5 py-3.5 text-sm">
                    <p>
                      <span className="font-medium">{User?.name ?? t.common.deletedUser}</span> {t.history.actions[action] ?? action}
                    </p>
                    {Object.entries(changes ?? {}).map(([field, { from, to }]) => (
                      <p key={field} className="line-clamp-4 text-xs break-words text-muted">
                        {t.field[field as keyof typeof t.field] ?? field}: {formatValue(field, from, names)} → <span className="text-ink">{formatValue(field, to, names)}</span>
                      </p>
                    ))}
                    <p className="text-xs text-muted">{formatDateTime(createdAt)}</p>
                  </li>
                ))}
              </ol>
              <Pager pagination={pagination} onPage={setPage} />
            </>
          );
        }}
      </QueryView>
    </Panel>
  );
}
