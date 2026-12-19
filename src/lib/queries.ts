import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getRawSession, subscribeSession, type ApiOptions } from './api';
import type { Session, User } from './types';
import { keyOf, withQuery } from './utils';

export const useApi = <T>(path: string, options: { enabled?: boolean; staleTime?: number } = {}) =>
  useQuery({ queryKey: keyOf(path), queryFn: () => api<T>(path), ...options });

// Sayfa veya filtre değişirken eski liste ekranda kalır
export const useList = <T>(path: string, options: { enabled?: boolean; staleTime?: number } = {}) =>
  useQuery({ queryKey: keyOf(path), queryFn: () => api<T[]>(path), placeholderData: keepPreviousData, ...options });

type SendOptions<V, R> = {
  // '/tasks' altındaki her şeyi, '/tasks/a/comments' yalnızca o görevin yorumlarını tazeler
  invalidates?: string[] | ((variables: V) => string[]);
  onSuccess?: (data: R, variables: V) => void;
  // Hata formda gösteriliyorsa bildirim çıkmaz
  inline?: boolean;
  // Kayıt silindi veya erişim bitti: açık detay sayfası onu yeniden istemesin, listeler açılınca tazelenir
  leaving?: boolean;
};

export const useSend = <V = void, R = unknown>(
  request: (variables: V) => [path: string, options: ApiOptions],
  { invalidates = [], onSuccess, inline, leaving }: SendOptions<V, R> = {},
) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (variables: V) => (await api<R>(...request(variables))).data,
    meta: { inline },
    onSuccess: (data, variables) => {
      const paths = typeof invalidates === 'function' ? invalidates(variables) : invalidates;
      paths.forEach((path) => client.invalidateQueries({ queryKey: keyOf(path), refetchType: leaving ? 'none' : 'active' }));
      onSuccess?.(data, variables);
    },
  });
};

export const useSession = (): Session | null => {
  const raw = useSyncExternalStore(subscribeSession, getRawSession, () => null);
  return raw ? JSON.parse(raw) : null;
};

// Rol sonradan değişebilir: sunucudaki hali gelene kadar oturumdaki kullanılır
export const useMe = (): Session['user'] & Partial<User> => {
  const session = useSession();
  const { data } = useApi<User>('/users/me', { enabled: session !== null });
  return data?.data ?? session?.user ?? { id: '', name: '', email: '', role: 'user' };
};

// Filtreler adres çubuğunda durur: geri tuşu ve bağlantı paylaşma çalışır, Next sunucusuna istek gitmez
export const useFilters = () => {
  const params = Object.fromEntries(useSearchParams());
  const pathname = usePathname();
  const setParams = (patch: Record<string, string | number | undefined>) =>
    window.history.replaceState(null, '', withQuery(pathname, { ...params, page: undefined, ...patch }));
  return [params as Record<string, string | undefined>, setParams] as const;
};

export const useDebounced = <T>(value: T) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
};
