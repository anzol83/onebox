import { describe, expect, it } from 'vitest';
import { AMBIGUOUS, SETS, generatePassword, passwordStrength } from '../../src/lib/password';
import { addMonths, diffYMD, nextBirthday, parseISODate } from '../../src/lib/date';
import { parseNumberInput } from '../../src/lib/number';
import { baseName, uniqueNames, validateFile, PDF_RULE, IMAGE_RULE } from '../../src/lib/files';
import { formatBytes, percentChange } from '../../src/lib/format';
import { searchTools } from '../../src/lib/search';

describe('password generator', () => {
  it('respects length and includes every selected set', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword(12, ['upper', 'lower', 'numbers', 'symbols'], false);
      expect(p).toHaveLength(12);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[0-9]/);
      expect([...p].some((c) => SETS.symbols.includes(c))).toBe(true);
    }
  });
  it('only uses selected characters and can avoid ambiguous ones', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword(64, ['lower', 'numbers'], true);
      expect(p).toMatch(/^[a-z0-9]+$/);
      expect(p).not.toMatch(AMBIGUOUS);
    }
  });
  it('is roughly uniform (no modulo bias)', () => {
    const counts = new Map<string, number>();
    const n = 200_000;
    const p = generatePassword(n, ['numbers'], false);
    for (const c of p) counts.set(c, (counts.get(c) ?? 0) + 1);
    expect(counts.size).toBe(10);
    for (const v of counts.values()) expect(Math.abs(v / n - 0.1)).toBeLessThan(0.006);
  });
  it('produces unique passwords', () => {
    const set = new Set(Array.from({ length: 1000 }, () => generatePassword(16, ['upper', 'lower', 'numbers'], false)));
    expect(set.size).toBe(1000);
  });
  it('rates strength by entropy', () => {
    expect(passwordStrength(8, 10).label).toBe('Weak');
    expect(passwordStrength(20, 88).label).toBe('Very strong');
  });
});

describe('age / date arithmetic', () => {
  const d = (s: string) => parseISODate(s)!;
  it('computes years, months and days', () => {
    expect(diffYMD(d('1990-05-15'), d('2026-12-10'))).toEqual({ years: 36, months: 6, days: 25 });
    expect(diffYMD(d('2000-01-31'), d('2000-03-01'))).toEqual({ years: 0, months: 1, days: 1 });
    expect(diffYMD(d('2020-02-29'), d('2021-02-28'))).toEqual({ years: 1, months: 0, days: 0 });
    expect(diffYMD(d('2020-02-29'), d('2024-02-29'))).toEqual({ years: 4, months: 0, days: 0 });
    expect(diffYMD(d('2026-12-10'), d('2026-12-10'))).toEqual({ years: 0, months: 0, days: 0 });
    expect(diffYMD(d('2025-12-31'), d('2026-01-01'))).toEqual({ years: 0, months: 0, days: 1 });
  });
  it('rejects impossible dates', () => {
    expect(parseISODate('2023-02-29')).toBeNull();
    expect(parseISODate('2024-13-01')).toBeNull();
    expect(parseISODate('2024-02-29')).not.toBeNull();
  });
  it('clamps month ends and finds next birthday', () => {
    expect(addMonths(d('2024-01-31'), 1)).toEqual({ y: 2024, m: 2, d: 29 });
    expect(nextBirthday(d('2000-02-29'), d('2026-03-01'))).toEqual({ y: 2027, m: 2, d: 28 });
    expect(nextBirthday(d('2000-12-10'), d('2026-12-10'))).toEqual({ y: 2026, m: 12, d: 10 });
  });
});

describe('number parsing', () => {
  it.each([
    ['1234.5', 1234.5], ['1,234.5', 1234.5], ['1 234,5', 1234.5], ['1.234.567,89', 1234567.89],
    ['1,5', 1.5], ['-3', -3], ['+2', 2], ['.5', 0.5], ['2e3', 2000], ['−4', -4], ['', null],
  ])('%s → %s', (input, expected) => expect(parseNumberInput(input)).toBe(expected));
  it.each(['abc', '1..2', '1,2,3', '12a', '--1', 'Infinity'])('rejects %s', (input) => expect(parseNumberInput(input)).toBeNaN());
});

describe('file helpers', () => {
  it('keeps Unicode in file names but strips unsafe characters', () => {
    expect(baseName('résumé final.pdf')).toBe('résumé final');
    expect(baseName('../../etc/passwd')).toBe('passwd');
    expect(baseName('写真.jpg')).toBe('写真');
    expect(baseName('???.png')).toBe('file');
  });
  it('de-duplicates names', () => {
    expect(uniqueNames(['a.pdf', 'b.pdf', 'a.pdf', 'a.pdf'])).toEqual(['a.pdf', 'b.pdf', 'a-2.pdf', 'a-3.pdf']);
  });
  it('validates type and size', () => {
    expect(validateFile(new File(['%PDF-'], 'a.pdf', { type: 'application/pdf' }), PDF_RULE)).toBeNull();
    expect(validateFile(new File(['%PDF-'], 'a.PDF', { type: '' }), PDF_RULE)).toBeNull();
    expect(validateFile(new File(['x'], 'a.txt', { type: 'text/plain' }), PDF_RULE)).toMatch(/not a supported/);
    expect(validateFile(new File([], 'a.png', { type: 'image/png' }), IMAGE_RULE)).toMatch(/empty/);
    const big = { name: 'big.png', type: 'image/png', size: IMAGE_RULE.maxBytes + 1 } as File;
    expect(validateFile(big, IMAGE_RULE)).toMatch(/too large/);
  });
  it('formats sizes and changes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(percentChange(200, 50)).toBe(-75);
  });
});

describe('search', () => {
  it('finds tools by name, category and task phrases', () => {
    expect(searchTools('merge')[0].id).toBe('merge-pdf');
    expect(searchTools('shrink photo')[0].id).toBe('image-compressor');
    expect(searchTools('developer').map((t) => t.id).sort()).toEqual(['base64', 'json-formatter', 'url-encoder', 'uuid-generator']);
    expect(searchTools('jpg to pdf')[0].id).toBe('images-to-pdf');
    expect(searchTools('humanize')[0].id).toBe('paraphraser');
    expect(searchTools('zzzqqq')).toEqual([]);
    expect(searchTools('   ')).toEqual([]);
  });
});
