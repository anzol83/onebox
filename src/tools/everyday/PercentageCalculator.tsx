import { useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { formatNumber } from '../../lib/format';
import { parseNumberInput } from '../../lib/number';

const parse = parseNumberInput;

type Result = { value?: string; error?: string; note?: string };

function NumField({ id, label, value, onChange, suffix }: { id: string; label: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  const invalid = value.trim() !== '' && Number.isNaN(parse(value));
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted">{label}</label>
      <div className="relative">
        <input id={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid} className={`input ${suffix ? 'pr-8' : ''} ${invalid ? 'border-red-400' : ''}`} placeholder="0" />
        {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-faint">{suffix}</span>}
      </div>
    </div>
  );
}

function CalcCard({ title, children, result, onClear }: { title: string; children: ReactNode; result: Result; onClear: () => void }) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <Button size="sm" variant="ghost" onClick={onClear}><RotateCcw className="size-3.5" aria-hidden /> Clear</Button>
      </div>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">{children}</div>
      <div className="mt-4 min-h-12 rounded-xl bg-subtle px-4 py-3" aria-live="polite">
        {result.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{result.error}</p>
        ) : result.value !== undefined ? (
          <p><span className="text-2xl font-semibold tabular-nums">{result.value}</span>{result.note && <span className="ml-2 text-sm text-muted">{result.note}</span>}</p>
        ) : (
          <p className="text-sm text-faint">Enter both values to see the result.</p>
        )}
      </div>
    </section>
  );
}

function calc(a: string, b: string, fn: (x: number, y: number) => Result): Result {
  const x = parse(a);
  const y = parse(b);
  if (x === null || y === null) return {};
  if (Number.isNaN(x) || Number.isNaN(y)) return { error: 'Please enter valid numbers.' };
  return fn(x, y);
}

export default function PercentageCalculator() {
  const [p1, setP1] = useState(['', '']);
  const [p2, setP2] = useState(['', '']);
  const [p3, setP3] = useState(['', '']);

  const r1 = calc(p1[0], p1[1], (x, y) => ({ value: formatNumber((x / 100) * y) }));
  const r2 = calc(p2[0], p2[1], (x, y) => (y === 0 ? { error: 'The second value cannot be zero.' } : { value: `${formatNumber((x / y) * 100, 4)}%` }));
  const r3 = calc(p3[0], p3[1], (x, y) => {
    if (x === 0) return { error: 'The starting value cannot be zero.' };
    const change = ((y - x) / Math.abs(x)) * 100;
    return {
      value: `${change > 0 ? '+' : ''}${formatNumber(change, 4)}%`,
      note: change > 0 ? `increase (${formatNumber(y - x)})` : change < 0 ? `decrease (${formatNumber(y - x)})` : 'no change',
    };
  });

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <CalcCard title="What is X% of Y?" result={r1} onClear={() => setP1(['', ''])}>
        <NumField id="p1a" label="Percentage" suffix="%" value={p1[0]} onChange={(v) => setP1([v, p1[1]])} />
        <span className="hidden pb-3 text-sm text-muted sm:block">of</span>
        <NumField id="p1b" label="Value" value={p1[1]} onChange={(v) => setP1([p1[0], v])} />
      </CalcCard>
      <CalcCard title="X is what % of Y?" result={r2} onClear={() => setP2(['', ''])}>
        <NumField id="p2a" label="Value X" value={p2[0]} onChange={(v) => setP2([v, p2[1]])} />
        <span className="hidden pb-3 text-sm text-muted sm:block">of</span>
        <NumField id="p2b" label="Total Y" value={p2[1]} onChange={(v) => setP2([p2[0], v])} />
      </CalcCard>
      <CalcCard title="Percentage increase/decrease" result={r3} onClear={() => setP3(['', ''])}>
        <NumField id="p3a" label="From" value={p3[0]} onChange={(v) => setP3([v, p3[1]])} />
        <span className="hidden pb-3 text-sm text-muted sm:block">to</span>
        <NumField id="p3b" label="To" value={p3[1]} onChange={(v) => setP3([p3[0], v])} />
      </CalcCard>
    </div>
  );
}
