import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { btn, download, fixture, makePdf, pdfPageSizes, sniff, trackErrors, upload } from './helpers';

test.describe('Merge PDF', () => {
  test('merges files in the chosen order, with previews, reordering and removal', async ({ page }) => {
    const errs = trackErrors(page);
    const a = await makePdf('alpha.pdf', [[201, 300], [202, 300], [203, 300]]);
    const b = await makePdf('beta.pdf', [[401, 300], [402, 300]]);
    const c = await makePdf('gamma.pdf', [[601, 300]]);
    await page.goto('/tools/pdf/merge-pdf');
    await upload(page, [a, b, c]);
    await expect(page.getByText('3 files · 6 pages')).toBeVisible();
    // First-page thumbnails render via PDF.js
    await expect(page.getByAltText(/First page of .*alpha\.pdf/)).toBeVisible();

    // Reorder: move gamma to the top with the arrow buttons, then remove beta
    await page.getByRole('button', { name: /Move .*gamma\.pdf up/ }).click();
    await page.getByRole('button', { name: /Move .*gamma\.pdf up/ }).click();
    await page.getByRole('button', { name: /Remove .*beta\.pdf/ }).click();
    await expect(page.getByText('2 files · 4 pages')).toBeVisible();

    await btn(page, 'Merge PDF').click();
    const out = await download(page, () => btn(page, 'Download merged PDF').click());
    expect(out.name).toBe('merged.pdf');
    expect(await pdfPageSizes(out.path)).toEqual([[601, 300], [201, 300], [202, 300], [203, 300]]);
    errs.expectNone();
  });

  test('drag and drop reorders files', async ({ page }) => {
    const a = await makePdf('one.pdf', [[111, 200]]);
    const b = await makePdf('two.pdf', [[222, 200]]);
    await page.goto('/tools/pdf/merge-pdf');
    await upload(page, [a, b]);
    const items = page.getByTestId('sortable-list').locator(':scope > li');
    await expect(items).toHaveCount(2);
    await items.nth(1).dragTo(items.nth(0));
    await expect(items.nth(0)).toContainText('two.pdf');
    await btn(page, 'Merge PDF').click();
    const out = await download(page, () => btn(page, 'Download merged PDF').click());
    expect(await pdfPageSizes(out.path)).toEqual([[222, 200], [111, 200]]);
  });

  test('rejects non-PDFs, damaged and password-protected files with recovery hints', async ({ page }) => {
    const ok = await makePdf('ok.pdf', [[300, 300]]);
    await page.goto('/tools/pdf/merge-pdf');
    await upload(page, [fixture('notes.txt')]);
    await expect(page.getByRole('alert')).toContainText('not a supported file');
    await upload(page, [ok, fixture('fake.pdf'), fixture('encrypted.pdf')]);
    await expect(page.getByText(/fake\.pdf” could not be read/)).toBeVisible();
    await expect(page.getByText(/encrypted\.pdf” is password-protected/)).toBeVisible();
    await expect(page.getByText(/2 files can’t be merged\. Remove them to continue\./)).toBeVisible();
    await expect(btn(page, 'Merge PDF')).toBeDisabled();
    await page.getByRole('button', { name: /Remove .*fake\.pdf/ }).click();
    await page.getByRole('button', { name: /Remove .*encrypted\.pdf/ }).click();
    await expect(page.getByText('Add at least one more PDF to merge.')).toBeVisible();
  });
});

test.describe('Split PDF', () => {
  const sizes = Array.from({ length: 12 }, (_, i) => [100 + i + 1, 400] as [number, number]);

  test('one file per range, downloaded as a ZIP with correct pages', async ({ page }) => {
    const errs = trackErrors(page);
    const src = await makePdf('report.pdf', sizes);
    await page.goto('/tools/pdf/split-pdf');
    await upload(page, [src]);
    await expect(page.getByText('12 pages')).toBeVisible();
    await page.getByLabel('Page ranges').fill('1-3, 5, 11-');
    await expect(page.getByText('Will create 3 PDF files: Pages 1–3 · Page 5 · Pages 11–12.')).toBeVisible();
    await expect(page.getByAltText('Page 1', { exact: true })).toBeVisible(); // page thumbnails
    await btn(page, 'Split PDF').click();
    const zipDl = await download(page, () => btn(page, 'Download all (ZIP)').click());
    expect(sniff(zipDl.bytes)).toBe('zip');
    const zip = await JSZip.loadAsync(zipDl.bytes);
    const names = Object.keys(zip.files);
    expect(names).toEqual(expect.arrayContaining([expect.stringMatching(/pages-1-3\.pdf$/), expect.stringMatching(/page-5\.pdf$/), expect.stringMatching(/pages-11-12\.pdf$/)]));
    const widths = async (n: string) => (await PDFDocument.load(await zip.file(n)!.async('uint8array'))).getPages().map((p) => p.getWidth());
    expect(await widths(names.find((n) => n.endsWith('pages-1-3.pdf'))!)).toEqual([101, 102, 103]);
    expect(await widths(names.find((n) => n.endsWith('page-5.pdf'))!)).toEqual([105]);
    expect(await widths(names.find((n) => n.endsWith('pages-11-12.pdf'))!)).toEqual([111, 112]);
    // Individual download works too
    const single = await download(page, () => page.getByRole('button', { name: 'Download Page 5' }).click());
    expect((await pdfPageSizes(single.path)).map((s) => s[0])).toEqual([105]);
    errs.expectNone();
  });

  test('extract into one file keeps the typed order', async ({ page }) => {
    const src = await makePdf('doc.pdf', sizes);
    await page.goto('/tools/pdf/split-pdf');
    await upload(page, [src]);
    await page.getByRole('radio', { name: 'Extract into one file' }).click();
    await page.getByLabel('Page ranges').fill('7, 2-3, 2');
    await btn(page, 'Split PDF').click();
    const out = await download(page, () => btn(page, 'Download').click());
    expect((await pdfPageSizes(out.path)).map((s) => s[0])).toEqual([107, 102, 103]);
  });

  test('every page separately; duplicate ranges get unique names', async ({ page }) => {
    const src = await makePdf('small.pdf', sizes.slice(0, 3));
    await page.goto('/tools/pdf/split-pdf');
    await upload(page, [src]);
    await page.getByRole('radio', { name: 'Every page separately' }).click();
    await expect(page.getByText('Will create 3 PDF files')).toBeVisible();
    await btn(page, 'Split PDF').click();
    await expect(page.getByText('3 PDFs are ready')).toBeVisible();
    await btn(page, 'Change pages').click();
    await page.getByRole('radio', { name: 'One file per range' }).click();
    await page.getByLabel('Page ranges').fill('1, 1');
    await btn(page, 'Split PDF').click();
    const zip = await JSZip.loadAsync((await download(page, () => btn(page, 'Download all (ZIP)').click())).bytes);
    const names = Object.keys(zip.files);
    expect(names).toHaveLength(2);
    expect(names.some((n) => n.endsWith('-page-1.pdf'))).toBe(true);
    expect(names.some((n) => n.endsWith('-page-1-2.pdf'))).toBe(true);
  });

  test('invalid ranges are explained inline and block splitting', async ({ page }) => {
    const src = await makePdf('x.pdf', sizes.slice(0, 4));
    await page.goto('/tools/pdf/split-pdf');
    await upload(page, [src]);
    for (const [input, msg] of [['3-1', /backwards/], ['9', /outside this document, which has 4 pages/], ['abc', /not a valid page/], ['', /at least one/]] as const) {
      await page.getByLabel('Page ranges').fill(input);
      await expect(page.getByText(msg)).toBeVisible();
      await expect(btn(page, 'Split PDF')).toBeDisabled();
    }
  });

  test('damaged PDF shows an error', async ({ page }) => {
    await page.goto('/tools/pdf/split-pdf');
    await upload(page, [fixture('fake.pdf')]);
    await expect(page.getByRole('alert')).toContainText('could not be read');
  });
});

test.describe('Compress PDF', () => {
  test('lossless optimisation produces a smaller, valid PDF when possible', async ({ page }) => {
    const src = await makePdf('bloated.pdf', Array.from({ length: 30 }, () => [595, 842] as [number, number]));
    await page.goto('/tools/pdf/compress-pdf');
    await upload(page, [src]);
    await btn(page, 'Compress PDF').click();
    await expect(page.getByText(/Reduced by \d+(\.\d)?%/)).toBeVisible();
    const out = await download(page, () => btn(page, 'Download compressed PDF').click());
    const { statSync } = await import('node:fs');
    expect(out.bytes.length).toBeLessThan(statSync(src).size);
    expect(await pdfPageSizes(out.path)).toHaveLength(30);
  });

  test('image compression reduces a scanned PDF, keeps page count and size, and shows a quality preview', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/pdf/compress-pdf');
    await upload(page, [fixture('scan.pdf')]);
    await page.getByRole('radio', { name: /balanced/ }).click();
    await expect(page.getByText(/text will no longer be selectable/)).toBeVisible();
    await btn(page, 'Compress PDF').click();
    await expect(page.getByText(/Reduced by \d+(\.\d)?%/)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Quality check — page 1')).toBeVisible();
    await expect(page.getByAltText('Compressed, page 1')).toBeVisible();
    const out = await download(page, () => btn(page, 'Download compressed PDF').click());
    const { statSync } = await import('node:fs');
    expect(out.bytes.length).toBeLessThan(statSync(fixture('scan.pdf')).size);
    expect(await pdfPageSizes(out.path)).toEqual(await pdfPageSizes(fixture('scan.pdf')));
    errs.expectNone();
  });

  test('never claims success when the result is not smaller', async ({ page }) => {
    // A tiny, already-optimised text PDF cannot be made smaller by rasterising
    const d = await PDFDocument.create();
    d.addPage([595, 842]);
    const { writeFileSync } = await import('node:fs');
    const path = (await makePdf('tiny.pdf', [[595, 842]])).replace('tiny.pdf', 'tiny-opt.pdf');
    writeFileSync(path, await d.save({ useObjectStreams: true }));
    await page.goto('/tools/pdf/compress-pdf');
    await upload(page, [path]);
    await page.getByRole('radio', { name: /strong/ }).click();
    await btn(page, 'Compress PDF').click();
    await expect(page.getByText('No reduction was possible with this method')).toBeVisible({ timeout: 30_000 });
    await expect(btn(page, 'Download compressed PDF')).toHaveCount(0);
    await expect(page.getByText(/Reduced by/)).toHaveCount(0);
  });

  test('password-protected PDFs are explained', async ({ page }) => {
    await page.goto('/tools/pdf/compress-pdf');
    await upload(page, [fixture('encrypted.pdf')]);
    await btn(page, 'Compress PDF').click();
    await expect(page.getByRole('alert')).toContainText('password-protected');
  });
});

test.describe('Images to PDF', () => {
  test('A4 with auto orientation: one page per image, in order, landscape for wide images', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/pdf/images-to-pdf');
    await upload(page, [fixture('photo.jpg'), fixture('rotated.jpg'), fixture('photo.webp'), fixture('transparent.png')]);
    await expect(page.getByTestId('sortable-list').locator('img')).toHaveCount(4);
    await page.getByRole('button', { name: /Remove .*photo\.webp/ }).click();
    await btn(page, 'Create PDF').click();
    const out = await download(page, () => btn(page, 'Download PDF').click());
    // photo.jpg 800×500 → landscape; rotated.jpg displays 200×400 → portrait; transparent.png 400×300 → landscape
    expect(await pdfPageSizes(out.path)).toEqual([[842, 595], [595, 842], [842, 595]]);
    errs.expectNone();
  });

  test('forced orientation and Letter size', async ({ page }) => {
    await page.goto('/tools/pdf/images-to-pdf');
    await upload(page, [fixture('photo.jpg')]);
    await page.getByRole('radio', { name: 'US Letter' }).click();
    await page.getByRole('radio', { name: 'Portrait' }).click();
    await btn(page, 'Create PDF').click();
    const out = await download(page, () => btn(page, 'Download PDF').click());
    expect(await pdfPageSizes(out.path)).toEqual([[612, 792]]);
  });

  test('fit-to-image respects EXIF rotation, and unusual formats are handled', async ({ page }) => {
    await page.goto('/tools/pdf/images-to-pdf');
    await upload(page, [fixture('rotated.jpg'), fixture('cmyk.jpg'), fixture('gray16.png'), fixture('photo.webp')]);
    await page.getByRole('radio', { name: 'Fit to image' }).click();
    await page.getByRole('radio', { name: 'None' }).click();
    await btn(page, 'Create PDF').click();
    const out = await download(page, () => btn(page, 'Download PDF').click());
    expect(await pdfPageSizes(out.path)).toEqual([[200, 400], [300, 200], [120, 80], [800, 500]]);
  });

  test('a damaged image produces a clear error', async ({ page }) => {
    await page.goto('/tools/pdf/images-to-pdf');
    await upload(page, [fixture('corrupt.jpg')]);
    await btn(page, 'Create PDF').click();
    await expect(page.getByRole('alert')).toContainText('corrupt.jpg” could not be read as an image');
  });
});
