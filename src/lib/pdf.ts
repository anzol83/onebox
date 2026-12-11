import { PDFDocument } from 'pdf-lib';

export class PdfReadError extends Error {}

/** Loads a PDF with pdf-lib and translates common failures into friendly messages. */
export async function loadPdf(data: ArrayBuffer | Uint8Array, name = 'This PDF'): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(data, { updateMetadata: false });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (/encrypt/i.test(msg)) throw new PdfReadError(`${name} is password-protected or encrypted. Remove the protection and try again.`);
    throw new PdfReadError(`${name} could not be read. It may be damaged or not a real PDF.`);
  }
}

export function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/**
 * Parses page ranges like "1-3, 5, 8-" into a list of ranges (1-based, inclusive).
 * Throws a descriptive error for invalid input.
 */
export function parseRanges(input: string, pageCount: number): { start: number; end: number }[] {
  const parts = input.replace(/\s*[-–—]\s*/g, '-').split(/[,;\s]+/).map((p) => p.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one page or range, e.g. 1-3, 5.');
  if (parts.length > 1000) throw new Error('Too many ranges. Please use 1,000 or fewer.');
  return parts.map((part) => {
    const m = /^(\d+)?(-)?(\d+)?$/.exec(part);
    if (!m || (!m[1] && !m[3])) throw new Error(`“${part}” is not a valid page or range.`);
    const start = m[1] ? Number(m[1]) : 1;
    const end = m[2] ? (m[3] ? Number(m[3]) : pageCount) : start;
    if (start < 1 || end < 1) throw new Error('Page numbers start at 1.');
    if (start > pageCount || end > pageCount) throw new Error(`“${part}” is outside this document, which has ${pageCount} page${pageCount === 1 ? '' : 's'}.`);
    if (start > end) throw new Error(`“${part}” goes backwards. Use the lower page number first.`);
    return { start, end };
  });
}

/** Copies the given 0-based page indices into a new PDF and returns its bytes. */
export async function extractPages(src: PDFDocument, indices: number[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save({ useObjectStreams: true });
}

/** Merges PDFs in the given order. `names` are used in error messages. */
export async function mergePdfs(files: { name: string; data: ArrayBuffer | Uint8Array }[]): Promise<{ bytes: Uint8Array; pages: number }> {
  const out = await PDFDocument.create();
  for (const f of files) {
    const src = await loadPdf(f.data, `“${f.name}”`);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  return { bytes: await out.save({ useObjectStreams: true }), pages: out.getPageCount() };
}
