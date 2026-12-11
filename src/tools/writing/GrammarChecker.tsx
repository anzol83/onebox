import { useState } from 'react';
import { CheckCircle2, SpellCheck, X } from 'lucide-react';
import { diffWords } from 'diff';
import { TextEditor } from '../../components/ui/TextEditor';
import { Button } from '../../components/ui/Button';
import { CopyButton } from '../../components/ui/CopyButton';
import { AiUnavailableNotice, ErrorMessage, LoadingState, Notice } from '../../components/ui/Feedback';
import { useAi } from '../../hooks/useAi';
import { cn } from '../../lib/cn';

interface Correction {
  original: string;
  suggestion: string;
  explanation: string;
}
interface GrammarResult {
  corrected: string;
  corrections: Correction[];
  truncated?: boolean;
}

export default function GrammarChecker() {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState('');
  const [view, setView] = useState<'changes' | 'corrected'>('changes');
  const { run, reset, cancel, loading, error, result, unavailable, maxChars } = useAi<GrammarResult>('grammar');
  const tooLong = text.length > maxChars;
  const canRun = !!text.trim() && !tooLong && !unavailable && !loading;

  const check = () => {
    if (!canRun) return;
    setChecked(text);
    run(text);
  };

  const parts = result ? diffWords(checked, result.corrected) : [];
  const unchanged = result && result.corrected.trim() === checked.trim();

  return (
    <div className="space-y-4">
      {unavailable && <AiUnavailableNotice />}
      <div className="card p-4 sm:p-5">
        <TextEditor label="Text to check" value={text} onChange={setText} placeholder="Paste text to check for grammar and spelling…" maxChars={maxChars} rows={9} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); check(); } }} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={check} loading={loading} disabled={!canRun}>
            {!loading && <SpellCheck className="size-4" aria-hidden />} {loading ? 'Checking…' : 'Check grammar'}
          </Button>
          {loading && <Button variant="ghost" onClick={cancel}>Stop</Button>}
          {result && (
            <Button variant="secondary" onClick={() => setText(result.corrected)} disabled={text === result.corrected}>
              Use corrected text
            </Button>
          )}
        </div>
        {tooLong && <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">Please shorten your text to {maxChars.toLocaleString()} characters or fewer.</p>}
      </div>

      {(loading || error || result) && (
        <div className="card p-4 sm:p-5" aria-live="polite">
          {loading ? (
            <LoadingState label="Checking…" />
          ) : error ? (
            <ErrorMessage>{error}</ErrorMessage>
          ) : result ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="tablist" aria-label="Result view" className="flex gap-1 rounded-xl bg-subtle p-1">
                  {(['changes', 'corrected'] as const).map((v) => (
                    <button
                      key={v}
                      role="tab"
                      aria-selected={view === v}
                      onClick={() => setView(v)}
                      className={cn('rounded-lg px-3 py-1.5 text-sm font-medium', view === v ? 'bg-surface shadow-sm' : 'text-muted')}
                    >
                      {v === 'changes' ? 'Original vs corrected' : 'Corrected text'}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <CopyButton text={result.corrected} label="Copy corrected text" />
                  <Button size="sm" variant="ghost" onClick={reset}><X className="size-4" aria-hidden /> Clear</Button>
                </div>
              </div>

              {unchanged ? (
                <Notice tone="success">No grammar or spelling issues were found.</Notice>
              ) : view === 'changes' ? (
                <p className="rounded-xl border border-line bg-subtle p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                  {parts.map((p, i) =>
                    p.added ? (
                      <ins key={i} className="rounded bg-emerald-100 px-0.5 text-emerald-900 no-underline dark:bg-emerald-500/20 dark:text-emerald-100">{p.value}</ins>
                    ) : p.removed ? (
                      <del key={i} className="rounded bg-red-100 px-0.5 text-red-800 dark:bg-red-500/20 dark:text-red-200">{p.value}</del>
                    ) : (
                      <span key={i}>{p.value}</span>
                    ),
                  )}
                </p>
              ) : (
                <p className="rounded-xl border border-line bg-subtle p-3.5 text-sm leading-relaxed whitespace-pre-wrap" data-testid="ai-output">{result.corrected}</p>
              )}
              {result.truncated && <Notice tone="warning">The result may be incomplete because the text was very long. Try checking a shorter section.</Notice>}

              {result.corrections.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold">Suggested corrections ({result.corrections.length})</h2>
                  <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                    {result.corrections.map((c, i) => (
                      <li key={i} className="flex gap-3 p-3.5 text-sm">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                        <div className="min-w-0">
                          <p className="break-words">
                            <del className="text-red-700 dark:text-red-300">{c.original || '∅'}</del>
                            <span className="mx-1.5 text-faint">→</span>
                            <ins className="font-medium text-emerald-700 no-underline dark:text-emerald-300">{c.suggestion || '∅'}</ins>
                          </p>
                          {c.explanation && <p className="mt-0.5 text-muted">{c.explanation}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
