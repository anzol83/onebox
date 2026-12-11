import { useMemo, useState } from 'react';
import { TextEditor } from '../../components/ui/TextEditor';
import { CopyButton } from '../../components/ui/CopyButton';
import { Toggle } from '../../components/ui/Toggle';
import { Button } from '../../components/ui/Button';
import { cleanText, type CleanOp as Op } from '../../lib/textTransforms';

const OPS: { id: Op; label: string; description: string }[] = [
  { id: 'extraSpaces', label: 'Remove extra spaces', description: 'Collapse repeated spaces and tabs into one space.' },
  { id: 'trimLines', label: 'Trim lines', description: 'Remove spaces at the start and end of every line.' },
  { id: 'emptyLines', label: 'Remove empty lines', description: 'Delete lines that are blank or only whitespace.' },
  { id: 'duplicateLines', label: 'Remove duplicate lines', description: 'Keep the first occurrence of each line.' },
  { id: 'trimAll', label: 'Remove leading/trailing whitespace', description: 'Trim the start and end of the whole text.' },
];

export default function TextCleaner() {
  const [text, setText] = useState('');
  const [ops, setOps] = useState<Set<Op>>(new Set(['extraSpaces', 'trimLines', 'trimAll']));
  const output = useMemo(() => cleanText(text, ops), [text, ops]);
  const removedChars = text.length - output.length;

  const toggle = (id: Op, on: boolean) =>
    setOps((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="space-y-4">
      <fieldset className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
        <legend className="sr-only">Cleaning operations</legend>
        {OPS.map((o) => (
          <Toggle key={o.id} label={o.label} description={o.description} checked={ops.has(o.id)} onChange={(v) => toggle(o.id, v)} />
        ))}
      </fieldset>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor label="Input" value={text} onChange={setText} placeholder="Paste messy text…" />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor
            label="Cleaned text"
            value={output}
            readOnly
            actions={false}
            toolbar={
              <>
                <Button size="sm" variant="ghost" onClick={() => setText(output)} disabled={output === text}>Use as input</Button>
                <CopyButton text={output} />
              </>
            }
          />
          {text && (
            <p className="mt-2 text-xs text-muted" aria-live="polite">
              {removedChars > 0 ? `Removed ${removedChars.toLocaleString()} characters.` : 'Nothing to clean with the selected options.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
