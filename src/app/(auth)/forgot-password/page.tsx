'use client';

import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { AuthCard, readForm } from '@/components/auth';
import { Button, ErrorNote, Field } from '@/components/ui';
import { fieldErrors } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSend } from '@/lib/queries';

export default function ForgotPasswordPage() {
  const t = useT();
  const forgot = useSend<{ email: string }>((body) => ['/auth/forgot-password', { method: 'POST', body }], { inline: true });
  return (
    <AuthCard title={t.auth.forgot} hint={forgot.isSuccess ? undefined : t.auth.forgotHint}>
      {forgot.isSuccess ? (
        <p role="status" className="flex items-start gap-3 text-sm">
          <span className="tint rounded-xl p-2.5 text-ok">
            <MailCheck aria-hidden className="size-5" />
          </span>
          <span>{t.auth.sent}</span>
        </p>
      ) : (
        <form className="space-y-4" onSubmit={(event) => forgot.mutate(readForm<'email'>(event))}>
          <Field label={t.field.email} error={fieldErrors(forgot.error).email}>
            <input name="email" type="email" className="input" required maxLength={255} autoComplete="username" />
          </Field>
          <ErrorNote error={forgot.error} />
          <Button type="submit" variant="primary" className="w-full" disabled={forgot.isPending}>
            {t.auth.sendLink}
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="link">
          {t.auth.toLogin}
        </Link>
      </p>
    </AuthCard>
  );
}
