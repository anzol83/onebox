import { useState } from 'react';
import { diffChars, diffLines, diffWordsWithSpace, type ChangeObject } from 'diff';
import { GitCompare, X } from 'lucide-react';
import { TextEditor } from '../../components/ui/TextEditor';
import { Button } from '../../components/ui/Button';
import { Segmented } from '../../components/ui/Segmented';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';

type Mode = 'lines' | 'words' | 'chars';
const MAX_TOTAL_CHARS = 1_000_000;
const DIFF_TIMEOUT_MS = 3000;

/** Returns undefined if the comparison is too expensive to finish in time. */
function runDiff(mode: Mode, a: string, b: string): ChangeObject<string>[] | undefined {
  const opts = { timeout: DIFF_TIMEOUT_MS };
  if (mode === 'lines') return diffLines(a, b, opts);
  if (mode === 'chars') return diffChars(a, b, opts);
  return diffWordsWithSpace(a, b, opts);
}

export default function TextDiff() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [mode, setMode] = useState<Mode>('words');
  const [result, setResult] = useState<ChangeObject<string>[] | null>(null);

  const [error, setError] = useState<string | null>(null);
  const compare = () => {
    setError(null);
    setResult(null);
    if (a.length + b.length > MAX_TOTAL_CHARS) {
      setError('These texts are too long to compare in the browser (over 1,000,000 characters combined). Try comparing a smaller section.');
      return;
    }
    const r = runDiff(mode, a, b);
    if (!r) {
      setError(mode === 'lines' ? 'The texts are too different to compare quickly. Try comparing smaller sections.' : 'There are too many differences to compare by ' + (mode === 'words' ? 'word' : 'character') + '. Try “Line” mode instead.');
      return;
    }
    setResult(r);
  };
  const clear = () => {
    setA('');
    setB('');
    setResult(null);
    setError(null);
  };

  const added = result?.filter((p) => p.added).reduce((n, p) => n + (p.count ?? 0), 0) ?? 0;
  const removed = result?.filter((p) => p.removed).reduce((n, p) => n + (p.count ?? 0), 0) ?? 0;
  const unit = mode === 'lines' ? 'lines' : mode === 'words' ? 'words' : 'characters';

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor label="Original text" value={a} onChange={(v) => { setA(v); setResult(null); }} placeholder="Paste the original…" rows={10} />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor label="Changed text" value={b} onChange={(v) => { setB(v); setResult(null); }} placeholder="Paste the changed version…" rows={10} />
        </div>
      </div>
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <Segmented label="Compare by" value={mode} onChange={(m) => { setMode(m); setResult(null); }} options={[{ value: 'lines', label: 'Line' }, { value: 'words', label: 'Word' }, { value: 'chars', label: 'Character' }]} />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={clear} disabled={!a && !b}><X className="size-4" aria-hidden /> Clear both</Button>
          <Button variant="primary" onClick={compare} disabled={!a.trim() && !b.trim()}><GitCompare className="size-4" aria-hidden /> Compare</Button>
        </div>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {result && (
        <div className="card p-4 sm:p-5" aria-live="polite">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <h2 className="font-semibold">Differences</h2>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">+{added} {unit}</span>
            <span className="rounded-md bg-red-100 px-2 py-0.5 font-medium text-red-800 dark:bg-red-500/20 dark:text-red-200">−{removed} {unit}</span>
          </div>
          {added === 0 && removed === 0 ? (
            <Notice tone="success">The two texts are identical.</Notice>
          ) : (
            <pre className="max-h-[60vh] overflow-auto rounded-xl border border-line bg-subtle p-3.5 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap">
              {result.map((p, i) =>
                p.added ? (
                  <ins key={i} className="bg-emerald-100 text-emerald-900 no-underline dark:bg-emerald-500/25 dark:text-emerald-100">{p.value}</ins>
                ) : p.removed ? (
                  <del key={i} className="bg-red-100 text-red-800 dark:bg-red-500/25 dark:text-red-200">{p.value}</del>
                ) : (
                  <span key={i}>{p.value}</span>
                ),
              )}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
