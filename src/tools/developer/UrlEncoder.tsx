import { useMemo, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { TextEditor } from '../../components/ui/TextEditor';
import { CopyButton } from '../../components/ui/CopyButton';
import { Segmented } from '../../components/ui/Segmented';
import { Toggle } from '../../components/ui/Toggle';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/Feedback';
import { decodeUrl } from '../../lib/encoding';

export default function UrlEncoder() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [fullUrl, setFullUrl] = useState(false);
  const [plus, setPlus] = useState(true);

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: null };
    try {
      if (mode === 'encode') return { output: fullUrl ? encodeURI(input) : encodeURIComponent(input), error: null };
      return { output: decodeUrl(input, plus), error: null };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Invalid input.' };
    }
  }, [input, mode, fullUrl, plus]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]} />
        {mode === 'encode' ? (
          <Toggle label="Full URL" description="Keep :/?#&= intact (encodeURI)" checked={fullUrl} onChange={setFullUrl} />
        ) : (
          <Toggle label="Treat + as space" description="For form-encoded query strings" checked={plus} onChange={setPlus} />
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor label="Input" value={input} onChange={setInput} placeholder={mode === 'encode' ? 'e.g. name=Jane Doe & city=São Paulo' : 'e.g. name%3DJane%20Doe'} className="[&_textarea]:font-mono [&_textarea]:text-[13px]" />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor
            label="Output"
            value={output}
            readOnly
            actions={false}
            className="[&_textarea]:font-mono [&_textarea]:text-[13px]"
            toolbar={
              <>
                <Button size="sm" variant="ghost" disabled={!output} onClick={() => { setMode(mode === 'encode' ? 'decode' : 'encode'); setInput(output); }}>
                  <ArrowDownUp className="size-4" aria-hidden /> Swap
                </Button>
                <CopyButton text={output} />
              </>
            }
          />
          {error && <ErrorMessage className="mt-3">{error}</ErrorMessage>}
        </div>
      </div>
    </div>
  );
}
