import { expect, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
export const FIXTURES = join(HERE, '../fixtures');
export const TMP = join(HERE, '../.tmp');
mkdirSync(TMP, { recursive: true });

export const fixture = (name: string) => join(FIXTURES, name);

/** Creates a PDF where each page has a distinct size, so page order can be verified later. */
export async function makePdf(name: string, sizes: [number, number][]): Promise<string> {
  const d = await PDFDocument.create();
  for (const s of sizes) d.addPage(s);
  const path = join(TMP, `${randomUUID()}-${name}`);
  writeFileSync(path, await d.save({ useObjectStreams: false }));
  return path;
}

export async function pdfPageSizes(path: string): Promise<[number, number][]> {
  const d = await PDFDocument.load(readFileSync(path));
  return d.getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())]);
}

/** Runs an action that triggers a download and saves the file. */
export async function download(page: Page, action: () => Promise<unknown>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), action()]);
  const path = join(TMP, `${randomUUID()}-${dl.suggestedFilename()}`);
  await dl.saveAs(path);
  return { path, name: dl.suggestedFilename(), bytes: readFileSync(path) };
}

export function sniff(bytes: Buffer): string {
  if (bytes.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  if (bytes[0] === 0x89 && bytes.subarray(1, 4).toString() === 'PNG') return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'zip';
  return 'unknown';
}

/** Decodes an image in the browser and returns its size and one pixel. */
export async function imageInfo(page: Page, bytes: Buffer, x = 2, y = 2) {
  return page.evaluate(
    async ({ b64, x, y }) => {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bin]));
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const px = Array.from(ctx.getImageData(x, y, 1, 1).data);
      return { width: bmp.width, height: bmp.height, pixel: px };
    },
    { b64: bytes.toString('base64'), x, y },
  );
}

/**
 * Collects console errors, uncaught exceptions, CSP violations and failed requests.
 * `allowFailed` lists URL patterns that may legitimately fail (e.g. /api/ai on static preview).
 */
export function trackErrors(page: Page, allowFailed: RegExp[] = [/\/api\/ai$/, /\/_vercel\/insights\//]) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (/^Failed to load resource/.test(m.text())) return; // reported precisely via 'response' below
    errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && !allowFailed.some((re) => re.test(r.url()))) errors.push(`${r.status()} ${r.url()}`);
  });
  return {
    errors,
    expectNone: () => expect(errors, errors.join('\n')).toEqual([]),
  };
}

export async function upload(page: Page, paths: string[]) {
  await page.getByTestId('file-input').first().setInputFiles(paths);
}

export const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
