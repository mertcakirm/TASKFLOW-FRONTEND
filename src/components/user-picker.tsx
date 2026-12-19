'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { useDebounced, useList } from '@/lib/queries';
import type { User } from '@/lib/types';
import { withQuery } from '@/lib/utils';
import { Button, QueryView } from './ui';

export type Picked = { id: string; name: string };

export function UserPicker({
  label,
  value,
  role,
  exclude = [],
  onChange,
}: {
  label: string;
  value: Picked | null;
  role?: User['role'];
  exclude?: string[];
  onChange: (user: Picked | null) => void;
}) {
  const t = useT();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const query = useList<User>(withQuery('/users', { search: term, role, limit: 8, sortBy: 'name', sortOrder: 'asc' }), {
    enabled: term !== '' && !value,
  });

  if (value) {
    return (
      <div className="space-y-1.5">
        <span className="block text-sm font-medium">{label}</span>
        <div className="flex min-h-10 items-center justify-between gap-2 rounded-md border border-line px-3 text-sm">
          <span className="truncate">{value.name}</span>
          <Button small variant="ghost" onClick={() => onChange(null)}>
            {t.common.change}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <label className="block space-y-1.5">
        <span className="block text-sm font-medium">{label}</span>
        <input
          type="search"
          className="input"
          maxLength={255}
          placeholder={t.users.pick}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          // Enter formu göndermesin: kişi listeden seçilir
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
        />
      </label>
      {term && (
        <div className="max-h-52 overflow-y-auto rounded-md border border-line">
          <QueryView query={query} empty={t.users.empty}>
            {(users) => (
              <ul>
                {users.map(({ id, name, email }) => (
                  <li key={id}>
                    <button
                      type="button"
                      disabled={exclude.includes(id)}
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-sunken disabled:opacity-40"
                      onClick={() => {
                        onChange({ id, name });
                        setSearch('');
                      }}
                    >
                      <span className="block truncate font-medium">{name}</span>
                      <span className="block truncate text-xs text-muted">{email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </div>
      )}
    </div>
  );
}
