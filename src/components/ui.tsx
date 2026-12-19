'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Archive, ArrowDown, Check, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, CircleDashed, CircleX, Copy, Equal, Flame, Inbox, LoaderCircle, Search, SignalHigh, X } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ApiResult } from '@/lib/api';
import { errorText, isOverdue } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useDebounced } from '@/lib/queries';
import type { Pagination, Project, Task } from '@/lib/types';

const variants = {
  primary: 'btn-primary',
  secondary: 'border border-line bg-field text-ink hover:border-accent/50',
  danger: 'text-danger tint hover:brightness-110',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
};

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof variants; small?: boolean };

export function Button({ variant = 'secondary', small, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap disabled:opacity-50 ${
        small ? 'min-h-9 px-3 text-xs' : 'min-h-11 px-4 text-sm'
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
    <p role="alert" className="tint flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 break-words">{errorText(error)}</span>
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
      className="panel-strong m-auto max-h-[90dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto p-5 text-ink sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="min-w-0 pt-1 text-lg break-words">{title}</h2>
        <Button variant="ghost" small aria-label={t.common.close} onClick={onClose}>
          <X aria-hidden className="size-4" />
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

type Status = Project['status'] | Task['status'];

export const statusTone: Record<Status, string> = {
  active: 'text-info', pending: 'text-warn', 'in-progress': 'text-info', completed: 'text-ok', cancelled: 'text-muted', archived: 'text-muted',
};
const statusIcons = {
  active: LoaderCircle, pending: CircleDashed, 'in-progress': LoaderCircle, completed: CircleCheck, cancelled: CircleX, archived: Archive,
};

export function StatusIcon({ status, className = 'size-3.5' }: { status: Status; className?: string }) {
  const Icon = statusIcons[status];
  return <Icon aria-hidden className={`shrink-0 ${className}`} />;
}

const pill = 'inline-flex items-center gap-1.5 rounded-full text-xs font-semibold whitespace-nowrap';

export function ProjectStatus({ status }: { status: Project['status'] }) {
  const t = useT();
  return (
    <span className={`tint ${pill} px-2.5 py-1 ${statusTone[status]}`}>
      <StatusIcon status={status} />
      {t.projectStatus[status]}
    </span>
  );
}

// onChange yoksa yalnızca rozet; varsa aynı görünümde açılır liste
export function TaskStatusPill({ status, label, disabled, onChange }: { status: Task['status']; label: string; disabled?: boolean; onChange?: (status: Task['status']) => void }) {
  const t = useT();
  return (
    <span className={`tint relative ${pill} ${statusTone[status]} ${onChange ? '' : 'px-2.5 py-1.5'}`}>
      <StatusIcon status={status} className={`size-3.5 ${onChange ? 'pointer-events-none absolute left-2.5' : ''}`} />
      {onChange ? (
        <>
          <select
            aria-label={label}
            className="min-h-8 appearance-none rounded-full bg-transparent pr-7 pl-7.5 [field-sizing:content]"
            disabled={disabled}
            value={status}
            onChange={(event) => onChange(event.target.value as Task['status'])}
          >
            {Object.entries(t.taskStatus).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 size-3.5" />
        </>
      ) : (
        t.taskStatus[status]
      )}
    </span>
  );
}

const priorities = {
  low: { tone: 'text-muted', Icon: ArrowDown },
  medium: { tone: 'text-info', Icon: Equal },
  high: { tone: 'text-warn', Icon: SignalHigh },
  urgent: { tone: 'text-danger', Icon: Flame },
};

export function Priority({ priority }: { priority: Task['priority'] }) {
  const { tone, Icon } = priorities[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${tone}`}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {useT().priority[priority]}
    </span>
  );
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const initials = name.split(/\s+/).filter(Boolean).map((word) => word[0]).filter((_, index, all) => index === 0 || index === all.length - 1).join('');
  const hue = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 0);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${large ? 'size-10 text-sm' : 'size-7 text-[0.65rem]'}`}
      style={{ background: `oklch(0.5 0.12 ${hue})` }}
    >
      {initials.toLocaleUpperCase('tr')}
    </span>
  );
}

export function DueDate({ task, children }: { task: Pick<Task, 'dueDate' | 'status'>; children: ReactNode }) {
  const t = useT();
  return isOverdue(task) ? (
    <span className="inline-flex items-center gap-1 font-semibold text-danger" title={t.overview.overdue}>
      <CircleAlert aria-hidden className="size-3.5 shrink-0" />
      {children}
      <span className="sr-only">{t.overview.overdue}</span>
    </span>
  ) : (
    <span>{children}</span>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-sunken">
      <div className="h-full rounded-full" style={{ width: `${value}%`, background: value === 100 ? 'var(--fill-completed)' : 'var(--fill-in-progress)' }} />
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
      return (
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted">
          <span className="rounded-2xl bg-sunken p-3">
            <Inbox aria-hidden className="size-6" />
          </span>
          {empty}
        </div>
      );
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
      <div className="h-4 w-2/3 rounded-full bg-sunken" />
      <div className="h-4 w-1/2 rounded-full bg-sunken" />
      <div className="h-4 w-3/5 rounded-full bg-sunken" />
    </div>
  );
}

export function Pager({ pagination, onPage }: { pagination?: Pagination; onPage: (page: number) => void }) {
  const t = useT();
  if (!pagination || (pagination.totalPages <= 1 && pagination.page === 1)) return null;
  const { page, totalPages } = pagination;
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
      <Button small disabled={page <= 1} onClick={() => onPage(Math.min(page - 1, totalPages || 1))}>
        <ChevronLeft aria-hidden className="size-4" />
        {t.common.previous}
      </Button>
      <span className="tabular-nums">{t.common.page(page, totalPages)}</span>
      <Button small disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        {t.common.next}
        <ChevronRight aria-hidden className="size-4" />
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
    <div className="relative w-full sm:w-64">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input type="search" aria-label={label} placeholder={label} maxLength={255} className="input !pl-10" value={text} onChange={(event) => setText(event.target.value)} />
    </div>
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
    <select
      aria-label={label}
      className={`input !w-auto max-w-56 font-medium [field-sizing:content] ${all !== undefined && value ? '!border-accent/60 text-accent' : ''}`}
      value={value}
      onChange={(event) => onChange(event.target.value || undefined)}
    >
      {all !== undefined && <option value="">{all}</option>}
      {Object.entries(options).map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

export function PageHeader({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 space-y-1">
        <h1 className="break-words">{title}</h1>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap gap-2">{children}</div>;
}

export function Panel({ title, icon, action, children }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex min-h-15 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2.5">
        <h2 className="flex items-center gap-2.5 [&_svg]:size-4.5 [&_svg]:text-accent">
          {icon}
          {title}
        </h2>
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
      {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
      <span aria-live="polite">{copied ? t.common.copied : t.common.copy}</span>
    </Button>
  );
}
