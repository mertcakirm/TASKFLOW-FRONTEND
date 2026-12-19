'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthCard, NewPassword, readForm } from '@/components/auth';
import { Button, ErrorNote, Field } from '@/components/ui';
import { setSession } from '@/lib/api';
import { fieldErrors } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSend } from '@/lib/queries';
import type { Session } from '@/lib/types';

export default function RegisterPage() {
  const t = useT();
  const router = useRouter();
  const token = useSearchParams().get('token');
  const register = useSend<{ name: string; password: string }, Session>(
    (form) => ['/auth/register', { method: 'POST', body: { ...form, token } }],
    {
      inline: true,
      onSuccess: (session) => {
        router.replace('/');
        setSession(session);
      },
    },
  );
  const errors = fieldErrors(register.error);
  const toLogin = (
    <p className="text-center text-sm">
      <Link href="/login" className="link">
        {t.auth.toLogin}
      </Link>
    </p>
  );
  if (!token) {
    return (
      <AuthCard title={t.auth.register} hint={t.auth.missingToken}>
        {toLogin}
      </AuthCard>
    );
  }
  return (
    <AuthCard title={t.auth.register} hint={t.auth.registerHint}>
      <form className="space-y-4" onSubmit={(event) => register.mutate(readForm<'name' | 'password'>(event))}>
        <Field label={t.field.name} error={errors.name}>
          <input name="name" className="input" required maxLength={255} autoComplete="name" />
        </Field>
        <NewPassword name="password" label={t.field.password} error={errors.password} />
        <ErrorNote error={register.error} />
        <Button type="submit" variant="primary" className="w-full" disabled={register.isPending}>
          {t.auth.registerAction}
        </Button>
      </form>
      {toLogin}
    </AuthCard>
  );
}
