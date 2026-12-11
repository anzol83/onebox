import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { CopyButton } from '../../components/ui/CopyButton';
import { Toggle } from '../../components/ui/Toggle';
import { ErrorMessage } from '../../components/ui/Feedback';
import { cn } from '../../lib/cn';
import { AMBIGUOUS, SETS, generatePassword, passwordStrength, type PasswordSet } from '../../lib/password';

const MIN = 4;
const MAX = 128;
const LABELS: Record<PasswordSet, string> = { upper: 'Uppercase (A–Z)', lower: 'Lowercase (a–z)', numbers: 'Numbers (0–9)', symbols: 'Symbols (!@#…)' };

export default function PasswordGenerator() {
  const [length, setLength] = useState(20);
  const [lengthDraft, setLengthDraft] = useState('20');
  const [enabled, setEnabled] = useState<Record<PasswordSet, boolean>>({ upper: true, lower: true, numbers: true, symbols: true });
  const [avoidAmbiguous, setAvoidAmbiguous] = useState(false);
  const [password, setPassword] = useState('');

  const selected = (Object.keys(enabled) as PasswordSet[]).filter((k) => enabled[k]);
  const pool = selected.reduce((n, k) => n + (avoidAmbiguous ? SETS[k].replace(AMBIGUOUS, '') : SETS[k]).length, 0);
  const selectedKey = selected.join();

  const regenerate = useCallback(() => {
    // Held only in component memory; never persisted, logged or sent anywhere.
    setPassword(selectedKey ? generatePassword(length, selectedKey.split(',') as PasswordSet[], avoidAmbiguous) : '');
  }, [length, avoidAmbiguous, selectedKey]);

  useEffect(regenerate, [regenerate]);

  const applyLength = (n: number) => {
    const v = Math.min(MAX, Math.max(MIN, Math.round(n)));
    setLength(v);
    setLengthDraft(String(v));
  };
  // Typing in the number box: accept intermediate values, apply once valid.
  const onDraft = (v: string) => {
    setLengthDraft(v);
    const n = Number(v);
    if (Number.isInteger(n) && n >= MIN && n <= MAX) setLength(n);
  };
  const draftInvalid = !(Number.isInteger(Number(lengthDraft)) && Number(lengthDraft) >= MIN && Number(lengthDraft) <= MAX);

  const s = passwordStrength(length, pool);
  const widths = { Weak: '25%', Fair: '50%', Strong: '75%', 'Very strong': '100%' } as const;
  const colors = { Weak: 'bg-red-500', Fair: 'bg-amber-500', Strong: 'bg-emerald-500', 'Very strong': 'bg-emerald-600' } as const;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <output
            aria-label="Generated password"
            aria-live="polite"
            className="min-h-14 flex-1 rounded-xl border border-line bg-subtle px-4 py-3 font-mono text-lg break-all select-all"
          >
            {password || <span className="font-sans text-base text-faint">Select at least one character type</span>}
          </output>
          <div className="flex gap-2">
            <Button onClick={regenerate} disabled={!selected.length} aria-label="Generate new password"><RefreshCw className="size-4" aria-hidden /> New</Button>
            <CopyButton text={password} size="md" variant="primary" />
          </div>
        </div>
        {password && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-muted">
              <span>Strength: <strong className="text-fg">{s.label}</strong></span>
              <span>~{Math.round(s.bits)} bits of entropy</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
              <div className={cn('h-full rounded-full transition-all', colors[s.label])} style={{ width: widths[s.label] }} />
            </div>
          </div>
        )}
      </div>
      <div className="card space-y-6 p-4 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pw-length-num" className="label mb-0">Length</label>
            <input
              id="pw-length-num"
              type="number"
              inputMode="numeric"
              min={MIN}
              max={MAX}
              value={lengthDraft}
              aria-invalid={draftInvalid}
              onChange={(e) => onDraft(e.target.value)}
              onBlur={() => applyLength(Number(lengthDraft) || length)}
              className={cn('input w-20 py-1.5 text-center', draftInvalid && 'border-red-400')}
            />
          </div>
          <input
            type="range"
            aria-label="Password length slider"
            min={MIN}
            max={MAX}
            value={length}
            onChange={(e) => applyLength(Number(e.target.value))}
            className="mt-3 w-full accent-accent-500"
          />
          {draftInvalid && <p className="mt-1 text-xs text-red-600 dark:text-red-400">Choose a length from {MIN} to {MAX}.</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(SETS) as PasswordSet[]).map((k) => (
            <Toggle key={k} label={LABELS[k]} checked={enabled[k]} onChange={(v) => setEnabled((e) => ({ ...e, [k]: v }))} />
          ))}
          <Toggle label="Avoid ambiguous characters" description="Excludes O, 0, I, l, 1 and |" checked={avoidAmbiguous} onChange={setAvoidAmbiguous} />
        </div>
        {!selected.length && <ErrorMessage>Select at least one character type.</ErrorMessage>}
      </div>
      <p className="text-center text-xs text-muted">Generated with <code>crypto.getRandomValues</code> on your device. Passwords are never stored or sent anywhere.</p>
    </div>
  );
}
