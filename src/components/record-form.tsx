'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { formatValue } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { changed, keyOf, rebase } from '@/lib/utils';

type Versioned = { id: string; version: number };

// Proje ve görev formlarının ortak kaydetme ve sürüm çakışması mantığı
export const useRecordForm = <R extends Versioned, F extends object>({
  collection,
  record,
  initial,
  toForm,
  toBody,
  onDone,
}: {
  collection: '/projects' | '/tasks';
  record?: R;
  initial: F;
  toForm: (record: R) => F;
  toBody: (form: Partial<F>) => object;
  onDone: (saved?: R) => void;
}) => {
  const client = useQueryClient();
  const [base, setBase] = useState(() => ({ version: record?.version, form: record ? toForm(record) : initial }));
  const [form, setForm] = useState(base.form);
  const [conflicts, setConflicts] = useState<[string, unknown][]>();

  const refresh = () =>
    ['/projects', '/tasks', '/summary'].forEach((path) => client.invalidateQueries({ queryKey: keyOf(path) }));

  const mutation = useMutation({
    meta: { inline: true },
    mutationFn: async () => {
      if (!record) return (await api<R>(collection, { method: 'POST', body: toBody(form) })).data;
      const changes = changed(base.form, form);
      if (Object.keys(changes).length === 0) return undefined;
      const path = `${collection}/${record.id}`;
      try {
        return (await api<R>(path, { method: 'PATCH', body: { version: base.version, ...toBody(changes) } })).data;
      } catch (error) {
        if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
          const { data: fresh } = await api<R>(path);
          const current = toForm(fresh);
          const merged = rebase(base.form, current, form);
          setBase({ version: fresh.version, form: current });
          setForm(merged.form);
          setConflicts(merged.conflicts.map((key) => [String(key), current[key]]));
          refresh();
        }
        throw error;
      }
    },
    onSuccess: (saved) => {
      if (saved) refresh();
      onDone(saved);
    },
  });

  const set = <K extends keyof F>(key: K, value: F[K]) => setForm((previous) => ({ ...previous, [key]: value }));
  return { form, set, mutation, conflicts };
};

export function ConflictNote({ conflicts }: { conflicts?: [string, unknown][] }) {
  const t = useT();
  if (!conflicts) return null;
  return (
    <div role="alert" className="space-y-2 rounded-xl border border-warn/50 px-3.5 py-3 text-sm">
      <p className="font-medium text-warn">{t.conflict.title}</p>
      <p>{conflicts.length ? t.conflict.current : t.conflict.merged}</p>
      {conflicts.length > 0 && (
        <dl className="space-y-1">
          {conflicts.map(([key, value]) => (
            <div key={key} className="flex gap-2">
              <dt className="text-muted">{t.field[key as keyof typeof t.field] ?? key}:</dt>
              <dd className="line-clamp-4 min-w-0 break-words">{formatValue(key, value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
