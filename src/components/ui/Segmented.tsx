import { cn } from '../../lib/cn';

interface Option<T extends string> {
  value: T;
  label: string;
}

/** Accessible single-choice selector rendered as pill buttons. */
export function Segmented<T extends string>({
  label, options, value, onChange, className,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <span className="label" id={`seg-${label}`}>{label}</span>
      <div role="radiogroup" aria-labelledby={`seg-${label}`} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn('chip')}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
