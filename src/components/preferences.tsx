'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { langStore, useT } from '@/lib/i18n';
import { themeStore, useStore } from '@/lib/store';

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, ReactNode][]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-1 rounded-xl bg-sunken p-1">
      {options.map(([key, name, content]) => (
        <button
          key={key}
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className={`flex min-h-8 flex-1 items-center justify-center rounded-lg px-2 text-xs font-bold ${key === value ? 'bg-solid text-accent shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {content}
        </button>
      ))}
    </div>
  );
}

const icon = 'size-4';

export function Preferences() {
  const t = useT();
  return (
    <div className="flex gap-2">
      <Segmented
        label={t.common.theme}
        value={useStore(themeStore)}
        onChange={themeStore.set}
        options={[
          ['light', t.theme.light, <Sun key="light" aria-hidden className={icon} />],
          ['dark', t.theme.dark, <Moon key="dark" aria-hidden className={icon} />],
          ['system', t.theme.system, <Monitor key="system" aria-hidden className={icon} />],
        ]}
      />
      <Segmented
        label={t.common.language}
        value={useStore(langStore)}
        onChange={langStore.set}
        options={[
          ['tr', 'Türkçe', 'TR'],
          ['en', 'English', 'EN'],
        ]}
      />
    </div>
  );
}
