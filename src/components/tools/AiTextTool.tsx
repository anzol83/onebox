import { useState } from 'react';
import { Sparkles, Square, X } from 'lucide-react';
import { TextEditor } from '../ui/TextEditor';
import { Segmented } from '../ui/Segmented';
import { Button } from '../ui/Button';
import { CopyButton } from '../ui/CopyButton';
import { AiUnavailableNotice, ErrorMessage, LoadingState, Notice } from '../ui/Feedback';
import { useAi } from '../../hooks/useAi';
import type { AiTask } from '../../services/ai';

interface Props<T extends string> {
  task: Exclude<AiTask, 'grammar'>;
  optionLabel: string;
  options: { value: T; label: string }[];
  defaultOption: T;
  actionLabel: string;
  outputLabel: string;
  placeholder: string;
  /** Optional explanation shown under the selector when an option is chosen. */
  optionHints?: Partial<Record<T, string>>;
}

interface AiOutput {
  output: string;
  option?: string;
  truncated?: boolean;
}

/** Shared interface for the AI rewrite tools (paraphrase, summarize, tone). */
export function AiTextTool<T extends string>({ task, optionLabel, options, defaultOption, actionLabel, outputLabel, placeholder, optionHints }: Props<T>) {
  const [text, setText] = useState('');
  const [option, setOption] = useState<T>(defaultOption);
  const { run, reset, cancel, loading, error, result, unavailable, maxChars } = useAi<AiOutput>(task);
  const output = result?.output ?? '';
  const tooLong = text.length > maxChars;
  const canRun = !!text.trim() && !tooLong && !unavailable && !loading;
  const usedLabel = options.find((o) => o.value === result?.option)?.label;
  const submit = () => canRun && run(text, option);

  return (
    <div className="space-y-4">
      {unavailable && <AiUnavailableNotice />}
      <div className="card p-4 sm:p-5">
        <Segmented label={optionLabel} options={options} value={option} onChange={setOption} />
        {optionHints?.[option] && <p className="mt-3 text-sm text-muted">{optionHints[option]}</p>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col p-4 sm:p-5">
          <TextEditor
            label="Your text"
            value={text}
            onChange={setText}
            placeholder={placeholder}
            maxChars={maxChars}
            rows={12}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={submit} loading={loading} disabled={!canRun}>
              {!loading && <Sparkles className="size-4" aria-hidden />} {loading ? 'Working…' : actionLabel}
            </Button>
            {loading && (
              <Button variant="ghost" onClick={cancel}>
                <Square className="size-3.5" aria-hidden /> Stop
              </Button>
            )}
            {!loading && text.trim() && !unavailable && <span className="hidden text-xs text-faint sm:inline">or press Ctrl/⌘ + Enter</span>}
          </div>
          {tooLong && (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
              Your text is {(text.length - maxChars).toLocaleString()} characters over the {maxChars.toLocaleString()}-character limit. Please shorten it.
            </p>
          )}
        </div>
        <div className="card flex flex-col p-4 sm:p-5">
          <div className="mb-1.5 flex min-h-8 flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">
              {outputLabel}
              {usedLabel && output && <span className="ml-2 rounded-md bg-subtle px-1.5 py-0.5 text-xs font-normal text-muted">{usedLabel}</span>}
            </h2>
            <div className="flex gap-1.5">
              <CopyButton text={output} variant="ghost" />
              <Button size="sm" variant="ghost" onClick={reset} disabled={!output && !error}>
                <X className="size-4" aria-hidden /> Clear
              </Button>
            </div>
          </div>
          <div className="min-h-48 flex-1 rounded-xl border border-line bg-subtle p-3.5 text-sm leading-relaxed" aria-live="polite" aria-busy={loading}>
            {loading ? (
              <LoadingState label="Generating… this usually takes a few seconds." />
            ) : error ? (
              <ErrorMessage>{error}</ErrorMessage>
            ) : output ? (
              <p className="whitespace-pre-wrap break-words" data-testid="ai-output">{output}</p>
            ) : (
              <p className="text-faint">The result will appear here.</p>
            )}
          </div>
          {result?.truncated && !loading && (
            <Notice tone="warning" className="mt-3">The result may be incomplete because the text was very long. Try a shorter section.</Notice>
          )}
        </div>
      </div>
    </div>
  );
}
