import { useId, useRef, useState, type DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/Feedback';
import { acceptAttr, validateFile, type FileRule } from '../../lib/files';
import { cn } from '../../lib/cn';

interface Props {
  rule: FileRule;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  /** Compact variant used for "add more" after files are selected. */
  compact?: boolean;
  disabled?: boolean;
  title?: string;
}

/** Drag-and-drop + browse uploader with type and size validation. Files never leave the browser. */
export function FileUploader({ rule, multiple, onFiles, compact, disabled, title }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handle = (list: FileList | null) => {
    if (!list || disabled) return;
    let files = Array.from(list);
    const errs: string[] = [];
    if (!multiple && files.length > 1) {
      errs.push('Only one file can be used here — the first file was selected.');
      files = files.slice(0, 1);
    }
    const ok = files.filter((f) => {
      const e = validateFile(f, rule);
      if (e) errs.push(e);
      return !e;
    });
    setErrors(errs);
    if (ok.length) onFiles(ok);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handle(e.dataTransfer.files);
  };

  const maxMb = Math.round(rule.maxBytes / (1024 * 1024));

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors',
          compact ? 'gap-2 px-4 py-5 sm:flex-row sm:gap-4' : 'gap-3 px-6 py-12 sm:py-14',
          dragging ? 'border-accent-500 bg-accent-50 dark:bg-accent-500/10' : 'border-line-strong bg-subtle/60',
          disabled && 'opacity-60',
        )}
      >
        {!compact && (
          <div className="grid size-12 place-items-center rounded-xl border border-line bg-surface text-accent-500 shadow-sm">
            <UploadCloud className="size-6" aria-hidden />
          </div>
        )}
        <div className={cn(compact && 'sm:text-left')}>
          <p className={cn('font-medium', compact && 'text-sm')}>
            {title ?? (multiple ? `Drop ${rule.label} files here` : `Drop a ${rule.label} file here`)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {rule.label} · up to {maxMb} MB {multiple ? 'each' : ''} · processed on your device
          </p>
        </div>
        <Button variant={compact ? 'secondary' : 'primary'} size={compact ? 'sm' : 'md'} onClick={() => inputRef.current?.click()} disabled={disabled}>
          {compact ? 'Add files' : 'Browse files'}
        </Button>
        <input
          id={id}
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={acceptAttr(rule)}
          multiple={multiple}
          onChange={(e) => handle(e.target.files)}
          aria-label={multiple ? 'Choose files' : 'Choose a file'}
          data-testid="file-input"
        />
      </div>
      {errors.length > 0 && (
        <ErrorMessage>
          {errors.length === 1 ? errors[0] : (
            <ul className="list-disc space-y-0.5 pl-4">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          )}
        </ErrorMessage>
      )}
    </div>
  );
}
