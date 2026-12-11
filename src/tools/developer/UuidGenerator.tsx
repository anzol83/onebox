import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { CopyButton } from '../../components/ui/CopyButton';
import { Toggle } from '../../components/ui/Toggle';

const MAX = 500;

/** RFC 4122 v4 UUID from the Web Crypto API (with a getRandomValues fallback). */
export function uuidv4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export default function UuidGenerator() {
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [ids, setIds] = useState<string[]>(() => Array.from({ length: 5 }, uuidv4));

  const fmt = (id: string) => {
    let s = noHyphens ? id.replace(/-/g, '') : id;
    if (upper) s = s.toUpperCase();
    return s;
  };
  const valid = Number.isInteger(count) && count >= 1 && count <= MAX;
  const list = ids.map(fmt);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-5 p-4 sm:p-5 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="uuid-count" className="label">How many</label>
            <input
              id="uuid-count"
              type="number"
              min={1}
              max={MAX}
              value={Number.isNaN(count) ? '' : count}
              onChange={(e) => setCount(e.target.valueAsNumber)}
              className="input w-28"
              aria-invalid={!valid}
            />
          </div>
          <Button variant="primary" disabled={!valid} onClick={() => setIds(Array.from({ length: count }, uuidv4))}>
            <RefreshCw className="size-4" aria-hidden /> Generate
          </Button>
        </div>
        <div className="flex flex-wrap gap-5">
          <Toggle label="Uppercase" checked={upper} onChange={setUpper} />
          <Toggle label="No hyphens" checked={noHyphens} onChange={setNoHyphens} />
        </div>
      </div>
      {!valid && <p className="text-sm text-red-600 dark:text-red-400">Enter a whole number from 1 to {MAX}.</p>}
      <div className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{list.length} UUID{list.length === 1 ? '' : 's'} (version 4)</h2>
          <CopyButton text={list.join('\n')} label="Copy all" />
        </div>
        <ul className="max-h-[480px] divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {list.map((id, i) => (
            <li key={ids[i] + i} className="flex items-center justify-between gap-3 px-3 py-2">
              <code className="min-w-0 truncate font-mono text-[13px] sm:text-sm">{id}</code>
              <CopyButton text={id} label="Copy" variant="ghost" aria-label={`Copy UUID ${i + 1}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
