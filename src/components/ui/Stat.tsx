import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-xl border border-line bg-surface px-4 py-3', className)}>
      <div className="text-xs font-medium tracking-wide text-faint uppercase">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </div>
  );
}
