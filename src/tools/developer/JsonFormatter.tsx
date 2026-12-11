import { useState } from 'react';
import { Braces, CheckCircle2, Minimize2 } from 'lucide-react';
import { TextEditor } from '../../components/ui/TextEditor';
import { CopyButton } from '../../components/ui/CopyButton';
import { Button } from '../../components/ui/Button';
import { ErrorMessage, Notice } from '../../components/ui/Feedback';
import { DownloadButton } from '../../components/ui/DownloadButton';
import { checkJson, reformatJson } from '../../lib/json';

type Status = { kind: 'error'; message: string; line?: number; column?: number } | { kind: 'valid'; message: string } | null;

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [status, setStatus] = useState<Status>(null);

  const apply = (mode: 'format' | 'minify' | 'validate') => {
    const src = input.replace(/^\uFEFF/, '');
    const r = checkJson(src);
    if (!r.ok) {
      setStatus({ kind: 'error', message: r.message, line: r.line, column: r.column });
      setOutput('');
      return;
    }
    if (mode === 'validate') {
      setStatus({ kind: 'valid', message: 'Valid JSON.' });
      return;
    }
    setOutput(reformatJson(src, mode === 'minify' ? null : indent === 'tab' ? '\t' : ' '.repeat(Number(indent))));
    setStatus({ kind: 'valid', message: mode === 'minify' ? 'Valid JSON — minified.' : 'Valid JSON — formatted.' });
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <div>
          <label htmlFor="json-indent" className="label">Indentation</label>
          <select id="json-indent" className="input w-36" value={indent} onChange={(e) => setIndent(e.target.value as typeof indent)}>
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => apply('format')}><Braces className="size-4" aria-hidden /> Format</Button>
          <Button onClick={() => apply('minify')}><Minimize2 className="size-4" aria-hidden /> Minify</Button>
          <Button onClick={() => apply('validate')}><CheckCircle2 className="size-4" aria-hidden /> Validate</Button>
        </div>
      </div>
      <div aria-live="polite">
        {status?.kind === 'error' && (
          <ErrorMessage>
            <span className="font-medium">Invalid JSON:</span> {status.message}
            {status.line !== undefined && <> — line {status.line}, column {status.column}</>}
          </ErrorMessage>
        )}
        {status?.kind === 'valid' && <Notice tone="success">{status.message}</Notice>}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor
            label="JSON input"
            value={input}
            onChange={(v) => { setInput(v); setStatus(null); }}
            placeholder='{"name": "Example", "tools": 24}'
            className="[&_textarea]:font-mono [&_textarea]:text-[13px]"
            rows={16}
          />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor
            label="Output"
            value={output}
            readOnly
            actions={false}
            className="[&_textarea]:font-mono [&_textarea]:text-[13px]"
            rows={16}
            toolbar={
              <>
                <DownloadButton blob={output ? new Blob([output], { type: 'application/json' }) : null} filename="formatted.json" size="sm" variant="ghost" />
                <CopyButton text={output} />
              </>
            }
          />
        </div>
      </div>
    </div>
  );
}
