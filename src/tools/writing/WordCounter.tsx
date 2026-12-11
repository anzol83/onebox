import { useMemo, useState } from 'react';
import { TextEditor } from '../../components/ui/TextEditor';
import { Stat } from '../../components/ui/Stat';
import { countText, formatDuration } from '../../lib/text';

export default function WordCounter() {
  const [text, setText] = useState('');
  const c = useMemo(() => countText(text), [text]);
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="card p-4 sm:p-5">
        <TextEditor label="Your text" value={text} onChange={setText} showCounts={false} rows={16} placeholder="Start typing or paste your text…" autoFocus />
      </div>
      <div className="grid grid-cols-2 content-start gap-3 lg:grid-cols-1" aria-live="polite">
        <Stat label="Words" value={c.words.toLocaleString()} />
        <Stat label="Characters" value={c.characters.toLocaleString()} />
        <Stat label="Characters (no spaces)" value={c.charactersNoSpaces.toLocaleString()} />
        <Stat label="Sentences" value={c.sentences.toLocaleString()} />
        <Stat label="Paragraphs" value={c.paragraphs.toLocaleString()} />
        <Stat label="Reading time" value={formatDuration(c.readingMinutes)} hint={`Speaking: ${formatDuration(c.speakingMinutes)}`} />
      </div>
    </div>
  );
}
