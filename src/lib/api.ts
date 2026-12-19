import type { Pagination, Session } from './types';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const KEY = 'taskflow-session';

const listeners = new Set<() => void>();

export const getRawSession = () => localStorage.getItem(KEY);
export const getSession = (): Session | null => JSON.parse(getRawSession() ?? 'null');
export const setSession = (session: Session | null) => {
  if (session) {
    const { accessToken, refreshToken, user } = session;
    localStorage.setItem(KEY, JSON.stringify({ accessToken, refreshToken, user }));
  } else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
};
// 'storage' diğer sekmelerdeki giriş ve çıkışı bildirir
export const subscribeSession = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export type ErrorDetail = { field?: string; message?: string; [key: string]: unknown };

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ErrorDetail[];
  requestId?: string | null;

  constructor(status: number, code: string, message = '', details?: ErrorDetail[], requestId?: string | null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export type ApiOptions = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: object; file?: File };
export type ApiResult<T> = { data: T; pagination?: Pagination; message?: string };

const send = async (path: string, { method = 'GET', body, file }: ApiOptions, token?: string) => {
  try {
    return await fetch(API + path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
        ...(file && { 'Content-Type': 'application/octet-stream' }),
      },
      body: file ?? (body && JSON.stringify(body)),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR');
  }
};

const toError = async (response: Response) => {
  // Aradaki bir proxy JSON olmayan hata sayfası dönebilir
  const body = await response.json().catch(() => ({}));
  return new ApiError(
    response.status,
    body.code ?? 'INTERNAL_ERROR',
    body.message,
    body.details,
    response.headers.get('X-Request-Id'),
  );
};

// Kilit, aynı anda tek yenileme yapılmasını sağlar (diğer sekmeler dahil).
// Aynı yenileme token'ı iki kez giderse sunucu oturumu kapatır.
const refresh = (expiredToken: string): Promise<Session | null> =>
  navigator.locks.request('taskflow-refresh', async () => {
    const session = getSession();
    if (!session || session.accessToken !== expiredToken) return session;
    const response = await send('/auth/refresh', { method: 'POST', body: { refreshToken: session.refreshToken } });
    if (response.status === 401) setSession(null);
    if (!response.ok) return null;
    const { data } = await response.json();
    setSession(data);
    return data;
  });

const request = async (path: string, options: ApiOptions) => {
  const token = getSession()?.accessToken;
  let response = await send(path, options, token);
  if (response.ok) return response;

  let error = await toError(response);
  if (token && error.code === 'TOKEN_INVALID') {
    const session = await refresh(token);
    if (session) {
      response = await send(path, options, session.accessToken);
      if (response.ok) return response;
      error = await toError(response);
    }
  }
  throw error;
};

// 204 yanıtında data undefined olur
export const api = async <T = void>(path: string, options: ApiOptions = {}): Promise<ApiResult<T>> => {
  const response = await request(path, options);
  return response.status === 204 ? { data: undefined as T } : response.json();
};

export const apiBlob = async (path: string) => (await request(path, {})).blob();
