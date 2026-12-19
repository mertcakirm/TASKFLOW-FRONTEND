'use client';

import { langStore, useT, type Lang } from '@/lib/i18n';
import { themeStore, useStore, type Theme } from '@/lib/store';

const className = 'min-h-9 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-sm';

export function Preferences() {
  const t = useT();
  return (
    <div className="flex gap-2">
      <select aria-label={t.common.theme} className={className} value={useStore(themeStore)} onChange={(event) => themeStore.set(event.target.value as Theme)}>
        {Object.entries(t.theme).map(([theme, label]) => (
          <option key={theme} value={theme}>
            {label}
          </option>
        ))}
      </select>
      <select aria-label={t.common.language} className={className} value={useStore(langStore)} onChange={(event) => langStore.set(event.target.value as Lang)}>
        <option value="tr">Türkçe</option>
        <option value="en">English</option>
      </select>
    </div>
  );
}
