'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ApiResult } from '@/lib/api';
import { errorText, isOverdue } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useDebounced } from '@/lib/queries';
import type { Pagination, Project, Task } from '@/lib/types';

const variants = {
  primary: 'bg-accent text-accent-ink hover:opacity-90',
  secondary: 'border border-line bg-surface hover:bg-sunken',
  danger: 'border border-line bg-surface text-danger hover:bg-sunken',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
};

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof variants; small?: boolean };

export function Button({ variant = 'secondary', small, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap disabled:opacity-50 ${
        small ? 'min-h-8 px-2.5 text-xs' : 'min-h-10 px-4 text-sm'
      } ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
      {error && <span className="block text-xs text-danger">{error}</span>}
    </label>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return error ? (
    <p role="alert" className="rounded-md border border-danger/40 px-3 py-2 text-sm text-danger">
      {errorText(error)}
    </p>
  ) : null;
}

// Yalnızca açıkken render edilir; Esc, odak hapsi ve odağın geri dönmesi tarayıcıdan gelir
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        // Dosya seçicinin iptali de buraya kabarır
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line bg-surface p-5 text-ink shadow-xl"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-lg">{title}</h2>
        <Button variant="ghost" small aria-label={t.common.close} onClick={onClose}>
          ✕
        </Button>
      </div>
      {children}
    </dialog>
  );
}

type ConfirmProps = {
  label: string;
  title?: string;
  message: string;
  variant?: 'danger' | 'secondary' | 'ghost';
  small?: boolean;
  mutation: { mutate: (variables: void, options?: { onSuccess?: () => void }) => void; isPending: boolean; error: unknown; reset: () => void };
  children?: ReactNode;
};

export function ConfirmButton({ label, title = label, message, variant = 'danger', small = true, mutation, children }: ConfirmProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    mutation.reset();
  };
  return (
    <>
      <Button variant={variant} small={small} onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Dialog title={title} onClose={close}>
          <div className="space-y-4">
            <p className="text-sm break-words text-muted">{message}</p>
            <ErrorNote error={mutation.error} />
            {children}
            <div className="flex justify-end gap-2">
              <Button onClick={close}>{t.common.cancel}</Button>
              <Button variant={variant === 'danger' ? 'danger' : 'primary'} disabled={mutation.isPending} onClick={() => mutation.mutate(undefined, { onSuccess: close })}>
                {title}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

const dots = {
  active: 'bg-info', pending: 'bg-warn', 'in-progress': 'bg-info', completed: 'bg-ok', cancelled: 'bg-muted', archived: 'bg-muted',
};

export function StatusDot({ status }: { status: Project['status'] | Task['status'] }) {
  return <span aria-hidden className={`size-2 shrink-0 rounded-full ${dots[status]}`} />;
}

export function ProjectStatus({ status }: { status: Project['status'] }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <StatusDot status={status} />
      {t.projectStatus[status]}
    </span>
  );
}

const priorityClass = { low: 'text-muted', medium: 'text-ink', high: 'text-warn font-medium', urgent: 'text-danger font-semibold' };

export function Priority({ priority }: { priority: Task['priority'] }) {
  return <span className={priorityClass[priority]}>{useT().priority[priority]}</span>;
}

export function DueDate({ task, children }: { task: Pick<Task, 'dueDate' | 'status'>; children: ReactNode }) {
  const t = useT();
  return isOverdue(task) ? (
    <span className="font-medium text-danger">
      {children} · {t.overview.overdue}
    </span>
  ) : (
    <span>{children}</span>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-sunken">
      <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
    </div>
  );
}

// Yükleniyor, hata ve boş durumlarını tek yerde çözer
export function QueryView<T>({
  query,
  empty,
  children,
}: {
  query: UseQueryResult<ApiResult<T>>;
  empty?: string;
  children: (data: T, pagination?: Pagination) => ReactNode;
}) {
  const t = useT();
  if (query.data) {
    const { data, pagination } = query.data;
    if (empty && Array.isArray(data) && data.length === 0 && (pagination?.page ?? 1) === 1) {
      return <p className="px-4 py-8 text-center text-sm text-muted">{empty}</p>;
    }
    return <div className={query.isPlaceholderData ? 'opacity-60' : ''}>{children(data, pagination)}</div>;
  }
  if (query.error) {
    return (
      <div className="flex flex-col items-start gap-3 p-4">
        <ErrorNote error={query.error} />
        <Button small onClick={() => query.refetch()}>
          {t.common.retry}
        </Button>
      </div>
    );
  }
  return (
    <div role="status" aria-label={t.common.loading} className="animate-pulse space-y-3 p-4">
      <div className="h-4 w-2/3 rounded bg-sunken" />
      <div className="h-4 w-1/2 rounded bg-sunken" />
      <div className="h-4 w-3/5 rounded bg-sunken" />
    </div>
  );
}

export function Pager({ pagination, onPage }: { pagination?: Pagination; onPage: (page: number) => void }) {
  const t = useT();
  if (!pagination || (pagination.totalPages <= 1 && pagination.page === 1)) return null;
  const { page, totalPages } = pagination;
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-muted">
      <Button small disabled={page <= 1} onClick={() => onPage(Math.min(page - 1, totalPages || 1))}>
        {t.common.previous}
      </Button>
      <span className="tabular-nums">{t.common.page(page, totalPages)}</span>
      <Button small disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        {t.common.next}
      </Button>
    </nav>
  );
}

export function SearchBox({ label, value = '', onChange }: { label: string; value?: string; onChange: (value: string | undefined) => void }) {
  const [text, setText] = useState(value);
  const debounced = useDebounced(text.trim());
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });
  const sent = useRef(value);
  useEffect(() => {
    if (debounced === sent.current) return;
    sent.current = debounced;
    latest.current(debounced || undefined);
  }, [debounced]);
  return (
    <input type="search" aria-label={label} placeholder={label} maxLength={255} className="input sm:w-56" value={text} onChange={(event) => setText(event.target.value)} />
  );
}

export function FilterSelect({
  label,
  value = '',
  options,
  all,
  onChange,
}: {
  label: string;
  value?: string;
  options: Record<string, string>;
  // undefined: boş seçenek yok (ör. sıralama)
  all?: string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <select aria-label={label} className="input !w-auto max-w-full" value={value} onChange={(event) => onChange(event.target.value || undefined)}>
      {all !== undefined && <option value="">{all}</option>}
      {Object.entries(options).map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 break-words">{title}</h1>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function CopyButton({ text }: { text: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <Button small onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}>
      <span aria-live="polite">{copied ? t.common.copied : t.common.copy}</span>
    </Button>
  );
}
