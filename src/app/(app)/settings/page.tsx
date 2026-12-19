'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { NewPassword, readForm } from '@/components/auth';
import { Button, CopyButton, ErrorNote, Field, PageHeader, Panel } from '@/components/ui';
import { setSession } from '@/lib/api';
import { fieldErrors, formatDateTime } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useMe, useSend } from '@/lib/queries';
import { showToast } from '@/lib/toast';
import type { Session, TwoFactorEnabled, TwoFactorSetup } from '@/lib/types';

function PasswordInput({ name, label, error }: { name: string; label: string; error?: string }) {
  return (
    <Field label={label} error={error}>
      <input name={name} type="password" className="input" required maxLength={1000} autoComplete="current-password" />
    </Field>
  );
}

function CodeInput({ error }: { error?: string }) {
  const t = useT();
  return (
    <Field label={t.auth.code} error={error}>
      <input name="code" className="input" required minLength={6} maxLength={32} autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} />
    </Field>
  );
}

function ChangePassword() {
  const t = useT();
  // key değişince alanlar temizlenir
  const [formKey, setFormKey] = useState(0);
  const change = useSend<{ oldPassword: string; newPassword: string }, Session>((body) => ['/auth/password', { method: 'PUT', body }], {
    inline: true,
    onSuccess: (session) => {
      setSession(session);
      setFormKey((key) => key + 1);
      showToast(t.settings.passwordChanged);
    },
  });
  const errors = fieldErrors(change.error);
  return (
    <Panel title={t.settings.password}>
      <form key={formKey} className="max-w-sm space-y-4 p-4" onSubmit={(event) => change.mutate(readForm<'oldPassword' | 'newPassword'>(event))}>
        <p className="text-sm text-muted">{t.settings.passwordHint}</p>
        <PasswordInput name="oldPassword" label={t.settings.oldPassword} error={errors.oldPassword} />
        <NewPassword name="newPassword" label={t.settings.newPassword} error={errors.newPassword} />
        <ErrorNote error={change.error} />
        <Button type="submit" variant="primary" disabled={change.isPending}>
          {t.settings.changePassword}
        </Button>
      </form>
    </Panel>
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const t = useT();
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div className="max-w-md space-y-4 p-4">
      <h3 className="font-semibold">{t.settings.recovery}</h3>
      <p className="text-sm text-muted">{t.settings.recoveryHint}</p>
      <ul className="grid grid-cols-1 gap-1 rounded-md bg-sunken p-3 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <CopyButton text={codes.join('\n')} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-accent" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
        {t.settings.recoveryConfirm}
      </label>
      <Button variant="primary" disabled={!confirmed} onClick={onDone}>
        {t.settings.finish}
      </Button>
    </div>
  );
}

function TwoFactor() {
  const t = useT();
  const { totpEnabledAt } = useMe();
  const [codes, setCodes] = useState<string[]>();
  const setup = useSend<{ password: string }, TwoFactorSetup>((body) => ['/auth/2fa/setup', { method: 'POST', body }], { inline: true });
  const enable = useSend<{ code: string }, TwoFactorEnabled>(({ code }) => ['/auth/2fa/enable', { method: 'POST', body: { code: code.trim() } }], {
    inline: true,
    invalidates: ['/users'],
    onSuccess: ({ recoveryCodes, ...session }) => {
      setSession(session);
      setCodes(recoveryCodes);
      setup.reset();
    },
  });
  const disable = useSend<{ password: string; code: string }>(
    ({ password, code }) => ['/auth/2fa/disable', { method: 'POST', body: { password, code: code.trim() } }],
    { inline: true, invalidates: ['/users'] },
  );

  if (codes) return <RecoveryCodes codes={codes} onDone={() => setCodes(undefined)} />;
  if (totpEnabledAt) {
    const errors = fieldErrors(disable.error);
    return (
      <form key="disable" className="max-w-sm space-y-4 p-4" onSubmit={(event) => disable.mutate(readForm<'password' | 'code'>(event))}>
        <p className="text-sm text-muted">{t.settings.twoFactorOn(formatDateTime(totpEnabledAt))}</p>
        <PasswordInput name="password" label={t.field.password} error={errors.password} />
        <CodeInput error={errors.code} />
        <ErrorNote error={disable.error} />
        <Button type="submit" variant="danger" disabled={disable.isPending}>
          {t.settings.disable}
        </Button>
      </form>
    );
  }
  if (setup.data) {
    return (
      <form key="enable" className="max-w-sm space-y-4 p-4" onSubmit={(event) => enable.mutate(readForm<'code'>(event))}>
        <p className="text-sm">{t.settings.scan}</p>
        {/* Koyu temada da okunabilmesi için zemin hep beyaz */}
        <div className="w-fit rounded-md bg-white p-3">
          <QRCodeSVG value={setup.data.otpauthUrl} size={176} title={t.settings.qr} />
        </div>
        <p className="text-sm text-muted">
          {t.settings.secret} <code className="block font-mono break-all text-ink">{setup.data.secret}</code>
        </p>
        <CodeInput error={fieldErrors(enable.error).code} />
        <ErrorNote error={enable.error} />
        <Button type="submit" variant="primary" disabled={enable.isPending}>
          {t.settings.enable}
        </Button>
      </form>
    );
  }
  return (
    <form key="setup" className="max-w-sm space-y-4 p-4" onSubmit={(event) => setup.mutate(readForm<'password'>(event))}>
      <p className="text-sm text-muted">{t.settings.twoFactorOff}</p>
      <PasswordInput name="password" label={t.field.password} error={fieldErrors(setup.error).password} />
      <ErrorNote error={setup.error} />
      <Button type="submit" variant="primary" disabled={setup.isPending}>
        {t.settings.start}
      </Button>
    </form>
  );
}

export default function SettingsPage() {
  const t = useT();
  const me = useMe();
  return (
    <>
      <PageHeader title={t.nav.settings} />
      <div className="space-y-6">
        <p className="text-sm text-muted">
          {me.name} · {me.email} · {t.role[me.role]}
        </p>
        <Panel title={t.settings.twoFactor}>
          <TwoFactor />
        </Panel>
        <ChangePassword />
      </div>
    </>
  );
}
