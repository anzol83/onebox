import { describe, expect, it } from 'vitest';
import { countText, countSentences, countWords, formatDuration } from '../../src/lib/text';
import { cleanText, toAlternating, toSentenceCase, toTitleCase } from '../../src/lib/textTransforms';

describe('word counter', () => {
  it('counts words, characters and paragraphs', () => {
    const c = countText('Hello world. This is a test!\n\nSecond paragraph here?');
    expect(c.words).toBe(9);
    expect(c.sentences).toBe(3);
    expect(c.paragraphs).toBe(2);
    expect(c.characters).toBe(52);
    expect(c.charactersNoSpaces).toBe(43);
  });
  it('handles empty and whitespace-only text', () => {
    expect(countText('')).toMatchObject({ words: 0, characters: 0, sentences: 0, paragraphs: 0 });
    expect(countText('   \n\n  ')).toMatchObject({ words: 0, sentences: 0, paragraphs: 0, charactersNoSpaces: 0 });
  });
  it('does not split sentences on decimals', () => {
    expect(countSentences('Pi is about 3.14 today. Nice.')).toBe(2);
  });
  it('counts emoji as one character and hyphenated/contracted words sensibly', () => {
    expect(countText('👍🏽').characters).toBe(2); // skin tone modifier is its own code point
    expect(countWords("don't stop well-known")).toBe(3);
  });
  it('counts CJK words via Intl.Segmenter', () => {
    expect(countWords('你好世界')).toBeGreaterThan(0);
  });
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0 sec');
    expect(formatDuration(0.5)).toBe('30 sec');
    expect(formatDuration(2.25)).toBe('2 min 15 sec');
  });
});

describe('case converter', () => {
  it('title case keeps small words lowercase except at the start', () => {
    expect(toTitleCase('the lord of the rings. a tale of two cities')).toBe('The Lord of the Rings. A Tale of Two Cities');
    expect(toTitleCase('ÉCOLE AND émile')).toBe('École and Émile');
  });
  it('sentence case', () => {
    expect(toSentenceCase('HELLO THERE. how are you? i am fine')).toBe('Hello there. How are you? I am fine');
  });
  it('alternating case skips non-letters', () => {
    expect(toAlternating('ab c1d')).toBe('aB c1D');
  });
});

describe('text cleaner', () => {
  const all = new Set(['extraSpaces', 'trimLines', 'emptyLines', 'duplicateLines', 'trimAll'] as const);
  it('applies all operations', () => {
    expect(cleanText('  a   b  \r\n\r\n  a   b  \nc\t\td\n\n', all)).toBe('a b\nc d');
  });
  it('applies only selected operations', () => {
    expect(cleanText('a  b\n\na  b', new Set(['extraSpaces']))).toBe('a b\n\na b');
    expect(cleanText('x\nx\n\nx', new Set(['duplicateLines']))).toBe('x\n');
    expect(cleanText('  x  ', new Set(['trimAll']))).toBe('x');
    expect(cleanText('  x  ', new Set())).toBe('  x  ');
  });
});
