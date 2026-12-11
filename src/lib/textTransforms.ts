/** Pure text transformations used by the Text tools (unit tested). */

export const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet', 'via', 'vs']);

export function toTitleCase(s: string): string {
  return s.replace(/[^\s]+/gu, (word, offset: number) => {
    const lower = word.toLocaleLowerCase();
    // first/last word of a line are always capitalized
    const before = s.slice(0, offset);
    const isFirst = before.trim() === '' || /[\n.:!?—–-]\s*$/.test(before);
    if (!isFirst && SMALL_WORDS.has(lower.replace(/[^\p{L}]/gu, ''))) return lower;
    return lower.replace(/\p{L}/u, (c) => c.toLocaleUpperCase());
  });
}

export function toSentenceCase(s: string): string {
  return s
    .toLocaleLowerCase()
    .replace(/(^\s*\p{L})|([.!?]\s+\p{L})|(\n\s*\p{L})/gu, (m) => m.toLocaleUpperCase())
    .replace(/\bi\b/g, 'I');
}

export function toAlternating(s: string): string {
  let i = 0;
  return [...s].map((c) => (/\p{L}/u.test(c) ? (i++ % 2 === 0 ? c.toLocaleLowerCase() : c.toLocaleUpperCase()) : c)).join('');
}

export type CleanOp = 'extraSpaces' | 'trimLines' | 'emptyLines' | 'duplicateLines' | 'trimAll';

export function cleanText(input: string, ops: Set<CleanOp>): string {
  let lines = input.replace(/\r\n?/g, '\n').split('\n');
  if (ops.has('extraSpaces')) lines = lines.map((l) => l.replace(/[ \t ]{2,}/g, ' ').replace(/\t/g, ' '));
  if (ops.has('trimLines')) lines = lines.map((l) => l.trim());
  if (ops.has('emptyLines')) lines = lines.filter((l) => l.trim() !== '');
  if (ops.has('duplicateLines')) {
    const seen = new Set<string>();
    lines = lines.filter((l) => {
      if (l.trim() === '') return true; // blank lines are handled by "Remove empty lines"
      if (seen.has(l)) return false;
      seen.add(l);
      return true;
    });
  }
  let out = lines.join('\n');
  if (ops.has('trimAll')) out = out.trim();
  return out;
}
