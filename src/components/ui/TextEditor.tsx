import { useId, useState, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { ClipboardPaste, X } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/cn';
import { countText } from '../../lib/text';

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  /** Show word/character counts under the editor. */
  showCounts?: boolean;
  /** Show Paste and Clear actions. */
  actions?: boolean;
  maxChars?: number;
  toolbar?: ReactNode;
  hideLabel?: boolean;
}

export function TextEditor({
  label, value, onChange, showCounts = true, actions = true, maxChars, toolbar, hideLabel, readOnly, className, rows = 10, ...rest
}: Props) {
  const id = useId();
  const counts = showCounts ? countText(value) : null;
  const over = maxChars !== undefined && value.length > maxChars;
  const [pasteHint, setPasteHint] = useState(false);

  const paste = async () => {
    setPasteHint(false);
    try {
      const text = await navigator.clipboard.readText();
      if (text) onChange?.(value ? `${value}${value.endsWith('\n') ? '' : '\n'}${text}` : text);
    } catch {
      // Clipboard read is blocked or unsupported — guide the user to paste with the keyboard.
      setPasteHint(true);
      document.getElementById(id)?.focus();
    }
  };

  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <div className="mb-1.5 flex min-h-8 flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className={cn('text-sm font-medium', hideLabel && 'sr-only')}>
          {label}
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {toolbar}
          {actions && !readOnly && (
            <>
              <Button size="sm" variant="ghost" onClick={paste} title="Paste from clipboard">
                <ClipboardPaste className="size-4" aria-hidden /> Paste
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onChange?.('')} disabled={!value} title="Clear text">
                <X className="size-4" aria-hidden /> Clear
              </Button>
            </>
          )}
        </div>
      </div>
      <textarea
        id={id}
        value={value}
        readOnly={readOnly}
        onChange={(e) => onChange?.(e.target.value)}
        rows={rows}
        spellCheck={!readOnly}
        className={cn('textarea flex-1', readOnly && 'bg-subtle', over && 'border-red-400 focus:border-red-500 focus:ring-red-500/15')}
        {...rest}
      />
      {pasteHint && (
        <p className="mt-1.5 text-xs text-muted" role="status">
          Your browser didn’t allow direct clipboard access. Click in the box and press Ctrl+V (⌘V on Mac), or long-press to paste.
        </p>
      )}
      {counts && (
        <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 text-xs text-faint">
          <span>
            {counts.words.toLocaleString()} {counts.words === 1 ? 'word' : 'words'} · {counts.characters.toLocaleString()} characters
          </span>
          {maxChars !== undefined && (
            <span className={cn(over && 'font-medium text-red-600 dark:text-red-400')}>
              {value.length.toLocaleString()} / {maxChars.toLocaleString()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
