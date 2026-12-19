import { useSyncExternalStore } from 'react';

export type Toast = { id: number; text: string; error?: boolean };

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const update = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};

export const dismissToast = (id: number) => update(toasts.filter((toast) => toast.id !== id));
export const showToast = (text: string, error = false) => {
  const id = Date.now() + Math.random();
  update([...toasts, { id, text, error }]);
  setTimeout(() => dismissToast(id), error ? 8000 : 4000);
};

const empty: Toast[] = [];
export const useToasts = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
    () => empty,
  );
