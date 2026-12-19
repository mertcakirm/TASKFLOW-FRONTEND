import { ApiError } from './api';
import { getT, langStore } from './i18n';
import type { Task } from './types';

const date = (value: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(langStore.get(), options).format(value);

export const formatDateTime = (iso: string) => date(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' });
// Saatsiz 'YYYY-AA-GG' UTC sayılır; yerel gece yarısı alınmazsa batıdaki saat dilimlerinde bir gün geri kayar
export const formatDay = (day: string) => date(new Date(`${day}T00:00`), { dateStyle: 'medium' });
export const formatToday = () => date(new Date(), { dateStyle: 'full' });
export const formatPercent = (value: number) => new Intl.NumberFormat(langStore.get(), { style: 'percent', maximumFractionDigits: 0 }).format(value / 100);
export const formatSize = (bytes: number) =>
  new Intl.NumberFormat(langStore.get(), { maximumFractionDigits: 1 }).format(bytes / (bytes < 1048576 ? 1024 : 1048576)) +
  (bytes < 1048576 ? ' KB' : ' MB');

export const isOverdue = ({ dueDate, status }: Pick<Task, 'dueDate' | 'status'>) =>
  dueDate !== null && (status === 'pending' || status === 'in-progress') && dueDate < new Date().toLocaleDateString('en-CA');

export const errorText = (error: unknown) => {
  const t = getT();
  if (!(error instanceof ApiError)) return t.crashed;
  const text = t.errors[error.code] ?? (error.message || t.errors.INTERNAL_ERROR);
  return error.code === 'INTERNAL_ERROR' && error.requestId ? `${text} (${t.requestId}: ${error.requestId})` : text;
};

// 'tags.3' gibi iç içe alanlar üst alanda gösterilir
export const fieldErrors = (error: unknown): Record<string, string | undefined> => {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_ERROR') return {};
  const t = getT();
  return Object.fromEntries(
    (error.details ?? []).map(({ field, message }) => [
      String(field).split('.')[0],
      langStore.get() === 'tr' ? message : t.invalidField,
    ]),
  );
};

// Geçmiş ve çakışma ekranlarında ham alan değerini okunur yapar
export const formatValue = (field: string, value: unknown, names: Record<string, string> = {}): string => {
  const t = getT();
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.join(', ') || '—';
  if (typeof value === 'object') return 'name' in value ? String(value.name) : JSON.stringify(value);
  const text = String(value);
  if (field === 'status') return { ...t.projectStatus, ...t.taskStatus }[text as Task['status']] ?? text;
  if (field === 'priority') return t.priority[text as Task['priority']] ?? text;
  if (field === 'dueDate') return formatDay(text);
  return names[text] ?? text;
};
