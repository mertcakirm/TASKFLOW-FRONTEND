'use client';

import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { useMe } from '@/lib/queries';

// Yalnızca görünüm içindir; asıl denetimi sunucu yapar
export default function ManagerLayout({ children }: { children: ReactNode }) {
  const t = useT();
  return useMe().role === 'manager' ? children : <p className="text-muted">{t.managerOnly}</p>;
}
