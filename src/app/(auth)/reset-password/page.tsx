'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthCard, NewPassword, readForm } from '@/components/auth';
import { Button, ErrorNote } from '@/components/ui';
import { setSession } from '@/lib/api';
import { fieldErrors } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useSend } from '@/lib/queries';
import { showToast } from '@/lib/toast';

export default function ResetPasswordPage() {
  const t = useT();
  const router = useRouter();
  const token = useSearchParams().get('token');
  const reset = useSend<{ newPassword: string }>((form) => ['/auth/reset-password', { method: 'POST', body: { ...form, token } }], {
    inline: true,
    onSuccess: () => {
      showToast(t.auth.resetDone);
      router.replace('/login');
      setSession(null);
    },
  });
  return (
    <AuthCard title={t.auth.reset} hint={token ? undefined : t.auth.missingToken}>
      {token && (
        <form className="space-y-4" onSubmit={(event) => reset.mutate(readForm<'newPassword'>(event))}>
          <NewPassword name="newPassword" label={t.settings.newPassword} error={fieldErrors(reset.error).newPassword} />
          <ErrorNote error={reset.error} />
          <Button type="submit" variant="primary" className="w-full" disabled={reset.isPending}>
            {t.auth.resetAction}
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="link">
          {t.auth.forgot}
        </Link>
      </p>
    </AuthCard>
  );
}
