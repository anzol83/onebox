import { useMemo, useState } from 'react';
import { TextEditor } from '../../components/ui/TextEditor';
import { CopyButton } from '../../components/ui/CopyButton';
import { Segmented } from '../../components/ui/Segmented';
import { Button } from '../../components/ui/Button';
import { toAlternating, toSentenceCase, toTitleCase } from '../../lib/textTransforms';

type Mode = 'upper' | 'lower' | 'title' | 'sentence' | 'alternating';

const convert: Record<Mode, (s: string) => string> = {
  upper: (s) => s.toLocaleUpperCase(),
  lower: (s) => s.toLocaleLowerCase(),
  title: toTitleCase,
  sentence: toSentenceCase,
  alternating: toAlternating,
};

export default function CaseConverter() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<Mode>('title');
  const output = useMemo(() => convert[mode](text), [text, mode]);

  return (
    <div className="space-y-4">
      <div className="card p-4 sm:p-5">
        <Segmented
          label="Convert to"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'upper', label: 'UPPERCASE' },
            { value: 'lower', label: 'lowercase' },
            { value: 'title', label: 'Title Case' },
            { value: 'sentence', label: 'Sentence case' },
            { value: 'alternating', label: 'aLtErNaTiNg' },
          ]}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4 sm:p-5">
          <TextEditor label="Input" value={text} onChange={setText} placeholder="Type or paste text…" />
        </div>
        <div className="card p-4 sm:p-5">
          <TextEditor
            label="Output"
            value={output}
            readOnly
            actions={false}
            toolbar={
              <>
                <Button size="sm" variant="ghost" onClick={() => setText(output)} disabled={!output || output === text}>Use as input</Button>
                <CopyButton text={output} />
              </>
            }
          />
        </div>
      </div>
    </div>
  );
}
