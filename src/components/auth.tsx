'use client';

import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import { setSession } from '@/lib/api';
import { fieldErrors } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSend } from '@/lib/queries';
import type { LoginResult } from '@/lib/types';
import { passwordTooLong } from '@/lib/utils';
import { Logo } from './logo';
import { Preferences } from './preferences';
import { Button, ErrorNote, Field } from './ui';

// Form alanlarını { ad: değer } olarak verir
export const readForm = <K extends string>(event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget)) as Record<K, string>;
};

export function AuthCard({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const t = useT();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo />
        <p className="text-sm text-muted">{t.auth.tagline}</p>
      </div>
      <div className="panel space-y-6 p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="!text-2xl">{title}</h1>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
        {children}
      </div>
      <div className="mx-auto w-full max-w-60">
        <Preferences />
      </div>
    </main>
  );
}

export function NewPassword({ name, label, error }: { name: string; label: string; error?: string }) {
  const t = useT();
  return (
    <Field label={label} hint={t.auth.passwordHint} error={error}>
      <input
        name={name}
        type="password"
        autoComplete="new-password"
        className="input"
        required
        minLength={8}
        onInput={({ currentTarget }) => currentTarget.setCustomValidity(passwordTooLong(currentTarget.value) ? t.auth.passwordTooLong : '')}
      />
    </Field>
  );
}

type Credentials = { email: string; password: string; code?: string };

export function LoginForm() {
  const t = useT();
  // İki adımlı girişte aynı istek kodla tekrarlanır; bilgiler o ana kadar yalnızca bellekte durur
  const [credentials, setCredentials] = useState<Credentials>();
  const login = useSend<Credentials, LoginResult>((body) => ['/auth/login', { method: 'POST', body }], {
    inline: true,
    onSuccess: (result, { email, password }) =>
      'twoFactorRequired' in result ? setCredentials({ email, password }) : setSession(result),
  });
  const errors = fieldErrors(login.error);

  if (credentials) {
    return (
      <AuthCard title={t.auth.code} hint={t.auth.codeHint}>
        <form key="code" className="space-y-4" onSubmit={(event) => login.mutate({ ...credentials, code: readForm<'code'>(event).code.trim() })}>
          <Field label={t.auth.code} error={errors.code}>
            <input name="code" className="input" autoFocus required minLength={6} maxLength={32} autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} />
          </Field>
          <ErrorNote error={login.error} />
          <Button type="submit" variant="primary" className="w-full" disabled={login.isPending}>
            {t.auth.login}
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setCredentials(undefined);
              login.reset();
            }}
          >
            {t.auth.back}
          </Button>
        </form>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={t.auth.login}>
      <form key="login" className="space-y-4" onSubmit={(event) => login.mutate(readForm<'email' | 'password'>(event))}>
        <Field label={t.field.email} error={errors.email}>
          <input name="email" type="email" className="input" required maxLength={255} autoComplete="username" />
        </Field>
        <Field label={t.field.password} error={errors.password}>
          <input name="password" type="password" className="input" required maxLength={1000} autoComplete="current-password" />
        </Field>
        <ErrorNote error={login.error} />
        <Button type="submit" variant="primary" className="w-full" disabled={login.isPending}>
          {t.auth.login}
        </Button>
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="link">
            {t.auth.forgot}
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
