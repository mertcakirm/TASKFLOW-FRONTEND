import { useSyncExternalStore } from 'react';

// localStorage'da duran, tüm sekmelerde eşitlenen tercih
export const createStore = <T extends string>(
  key: string,
  parse: (stored: string | null) => T,
  apply: (value: T) => void,
) => {
  const listeners = new Set<() => void>();
  const get = () => parse(localStorage.getItem(key));
  return {
    get,
    set: (value: T) => {
      localStorage.setItem(key, value);
      apply(value);
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      const onStorage = () => {
        apply(get());
        listener();
      };
      listeners.add(listener);
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
  };
};

export const useStore = <T extends string>(store: { get: () => T; subscribe: (listener: () => void) => () => void }) =>
  useSyncExternalStore(store.subscribe, store.get, store.get);

export type Theme = 'system' | 'light' | 'dark';
export const themeStore = createStore<Theme>(
  'taskflow-theme',
  (stored) => (stored === 'light' || stored === 'dark' ? stored : 'system'),
  (theme) => (document.documentElement.dataset.theme = theme),
);
