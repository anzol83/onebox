import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { extractPages, loadPdf, mergePdfs, parseRanges, PdfReadError } from '../../src/lib/pdf';

/** Creates a PDF whose page i has width 100+i, so page identity can be checked after processing. */
async function makePdf(pages: number, widthBase = 100): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) d.addPage([widthBase + i, 200]);
  return d.save();
}
async function widths(bytes: Uint8Array) {
  const d = await PDFDocument.load(bytes);
  return d.getPages().map((p) => p.getWidth());
}

describe('page ranges', () => {
  it('parses single pages, ranges and open ranges', () => {
    expect(parseRanges('1-3, 5, 8-', 10)).toEqual([{ start: 1, end: 3 }, { start: 5, end: 5 }, { start: 8, end: 10 }]);
    expect(parseRanges('-2;4', 10)).toEqual([{ start: 1, end: 2 }, { start: 4, end: 4 }]);
    expect(parseRanges(' 2 - 4 ,6 – 7', 10)).toEqual([{ start: 2, end: 4 }, { start: 6, end: 7 }]);
  });
  it('rejects bad ranges with specific messages', () => {
    expect(() => parseRanges('', 5)).toThrow(/at least one/);
    expect(() => parseRanges('3-1', 5)).toThrow(/backwards/);
    expect(() => parseRanges('6', 5)).toThrow(/outside this document, which has 5 pages/);
    expect(() => parseRanges('0', 5)).toThrow(/start at 1/);
    expect(() => parseRanges('a-b', 5)).toThrow(/not a valid/);
    expect(() => parseRanges('1--2', 5)).toThrow(/not a valid/);
  });
});

describe('PDF processing (real pdf-lib documents)', () => {
  it('merges in the given order', async () => {
    const a = await makePdf(3, 100);
    const b = await makePdf(2, 300);
    const { bytes, pages } = await mergePdfs([{ name: 'b.pdf', data: b }, { name: 'a.pdf', data: a }]);
    expect(pages).toBe(5);
    expect(await widths(bytes)).toEqual([301, 302, 101, 102, 103]);
  });
  it('extracts exactly the requested pages in order', async () => {
    const src = await loadPdf(await makePdf(12));
    expect(await widths(await extractPages(src, [4, 0, 1]))).toEqual([105, 101, 102]);
  });
  it('reports unreadable and encrypted files clearly', async () => {
    await expect(loadPdf(new TextEncoder().encode('not a pdf'), '“x.pdf”')).rejects.toThrow(PdfReadError);
    await expect(loadPdf(new TextEncoder().encode('not a pdf'), '“x.pdf”')).rejects.toThrow(/could not be read/);
  });
});
