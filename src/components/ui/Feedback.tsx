import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock3, Info, Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

export function LoadingState({ label = 'Working…', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-2.5 py-10 text-sm text-muted', className)}>
      <Loader2 className="size-5 animate-spin text-accent-500" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function ErrorMessage({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className={cn(
        'flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

type NoticeTone = 'info' | 'success' | 'warning';
const toneStyles: Record<NoticeTone, { cls: string; icon: LucideIcon }> = {
  info: { cls: 'border-line bg-subtle text-muted', icon: Info },
  success: {
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200',
    icon: CheckCircle2,
  },
  warning: {
    cls: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
    icon: AlertCircle,
  },
};

export function Notice({ tone = 'info', children, className }: { tone?: NoticeTone; children: ReactNode; className?: string }) {
  const { cls, icon: Icon } = toneStyles[tone];
  return (
    <div className={cn('flex gap-2.5 rounded-xl border px-3.5 py-3 text-sm', cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Info,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      <div className="mb-3 grid size-11 place-items-center rounded-xl bg-subtle text-faint">
        <Icon className="size-5" aria-hidden />
      </div>
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Shown by AI tools when the AI service is not available. Intentionally non-technical. */
export function AiUnavailableNotice() {
  return (
    <div role="status" className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
      <Clock3 className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="font-medium">This tool is temporarily unavailable. Please try again later.</p>
    </div>
  );
}
