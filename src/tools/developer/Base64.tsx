import { useMemo, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { TextEditor } from '../../components/ui/TextEditor';
import { CopyButton } from '../../components/ui/CopyButton';
import { Segmented } from '../../components/ui/Segmented';
import { Toggle } from '../../components/ui/Toggle';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/Feedback';
import { decodeBase64, encodeBase64 } from '../../lib/encoding';

export default function Base64() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: null };
    try {
      return { output: mode === 'encode' ? encodeBase64(input, urlSafe) : decodeBase64(input), error: null };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'Invalid input.' };
    }
  }, [input, mode, urlSafe]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]} />
        {mode === 'encode' && <Toggle label="URL-safe" description="Use - and _ without padding" checked={urlSafe} onChange={setUrlSafe} />}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor
            label={mode === 'encode' ? 'Text' : 'Base64'}
            value={input}
            onChange={setInput}
            placeholder={mode === 'encode' ? 'Type text to encode (Unicode and emoji supported)…' : 'Paste Base64 to decode…'}
            className="[&_textarea]:font-mono [&_textarea]:text-[13px]"
          />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor
            label={mode === 'encode' ? 'Base64' : 'Decoded text'}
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
