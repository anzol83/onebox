import { cn } from '../../lib/cn';
import { brand } from '../../config/brand';

/** Brand mark: four tool tiles inside one box — one highlighted. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" className="fill-fg" />
      <rect x="8" y="8" width="7" height="7" rx="2" className="fill-bg" />
      <rect x="17" y="8" width="7" height="7" rx="2" className="fill-bg" opacity="0.55" />
      <rect x="8" y="17" width="7" height="7" rx="2" className="fill-bg" opacity="0.55" />
      <rect x="17" y="17" width="7" height="7" rx="3.5" fill="var(--color-accent-500)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className="text-[17px] font-bold tracking-[0.08em]">{brand.name}</span>
    </span>
  );
}
