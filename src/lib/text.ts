export interface TextCounts {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingMinutes: number;
  speakingMinutes: number;
}

const hasSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl;
const segmenter = hasSegmenter ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
const sentenceSegmenter = hasSegmenter ? new Intl.Segmenter(undefined, { granularity: 'sentence' }) : null;

/** Counts sentences that contain at least one letter or digit. Handles decimals like 3.14 correctly. */
export function countSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const hasContent = (s: string) => /[\p{L}\p{N}]/u.test(s);
  if (sentenceSegmenter) {
    let n = 0;
    // Treat blank-line-separated blocks (headings, list items) as separate sentences too.
    for (const block of trimmed.split(/\n\s*\n/)) {
      for (const seg of sentenceSegmenter.segment(block)) if (hasContent(seg.segment)) n++;
    }
    return n;
  }
  return (trimmed.match(/[^.!?…。！？]+(?:[.!?…。！？]+|$)/g) ?? []).filter(hasContent).length;
}

export function countWords(text: string): number {
  if (!text.trim()) return 0;
  if (segmenter) {
    // Words joined by a hyphen or apostrophe ("well-known", "don't") count once, like word processors do.
    let n = 0;
    let prevWord = false;
    let joiner = false;
    for (const s of segmenter.segment(text)) {
      if (s.isWordLike) {
        if (!(prevWord && joiner)) n++;
        prevWord = true;
        joiner = false;
      } else if (prevWord && !joiner && /^[-‐‑'’]$/.test(s.segment)) {
        joiner = true;
      } else {
        prevWord = false;
        joiner = false;
      }
    }
    return n;
  }
  return text.trim().split(/\s+/).length;
}

export function countText(text: string): TextCounts {
  const words = countWords(text);
  const characters = [...text].length; // counts emoji/surrogate pairs as one
  const charactersNoSpaces = [...text.replace(/\s/g, '')].length;
  const trimmed = text.trim();
  const sentences = countSentences(text);
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingMinutes: words / 238,
    speakingMinutes: words / 150,
  };
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 sec';
  const totalSeconds = Math.max(1, Math.round(minutes * 60));
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return s ? `${m} min ${s} sec` : `${m} min`;
}
