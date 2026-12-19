import { Check } from 'lucide-react';

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
      <span className="btn-primary flex size-9 items-center justify-center rounded-xl">
        <Check aria-hidden strokeWidth={3} className="size-5" />
      </span>
      TaskFlow
    </span>
  );
}
