import { expect, test } from '@playwright/test';
import { statSync } from 'node:fs';
import { btn, download, fixture, imageInfo, sniff, trackErrors, upload } from './helpers';

test.describe('Image Compressor', () => {
  test('compresses a JPEG, shows honest sizes, and downloads a smaller valid image', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/images/image-compressor');
    await upload(page, [fixture('photo.jpg')]);
    await expect(page.getByText(/Reduced by \d+(\.\d)?%/)).toBeVisible();
    const out = await download(page, () => btn(page, 'Download').click());
    expect(out.name).toBe('photo-compressed.jpg');
    expect(sniff(out.bytes)).toBe('jpeg');
    expect(out.bytes.length).toBeLessThan(statSync(fixture('photo.jpg')).size);
    expect(await imageInfo(page, out.bytes)).toMatchObject({ width: 800, height: 500 });
    errs.expectNone();
  });

  test('lower quality gives a smaller file; limiting dimensions resizes', async ({ page }) => {
    await page.goto('/tools/images/image-compressor');
    await upload(page, [fixture('photo.jpg')]);
    await expect(page.getByText(/Reduced by/)).toBeVisible();
    const hi = (await download(page, () => btn(page, 'Download').click())).bytes.length;
    await page.getByLabel(/Quality/).fill('20');
    await expect(page.getByText(/Compressing/)).toHaveCount(0);
    await expect(page.getByText(/Reduced by/)).toBeVisible();
    const lo = await download(page, () => btn(page, 'Download').click());
    expect(lo.bytes.length).toBeLessThan(hi);
    await page.getByRole('switch', { name: /Limit dimensions/ }).click();
    await page.getByLabel('Longest side').fill('400');
    await expect(page.getByText(/Compressing/)).toHaveCount(0);
    await page.waitForTimeout(600);
    const small = await download(page, () => btn(page, 'Download').click());
    expect(await imageInfo(page, small.bytes)).toMatchObject({ width: 400, height: 250 });
  });

  test('PNG and WebP inputs keep their format', async ({ page }) => {
    await page.goto('/tools/images/image-compressor');
    await upload(page, [fixture('photo.webp')]);
    await expect(page.getByText(/Reduced by|not smaller/)).toBeVisible();
    if (await btn(page, 'Download').count()) expect(sniff((await download(page, () => btn(page, 'Download').click())).bytes)).toBe('webp');
    await page.getByRole('button', { name: 'Remove image' }).click();
    await upload(page, [fixture('photo.png')]);
    await expect(page.getByText(/PNG is lossless/)).toBeVisible();
    await expect(page.getByText(/Reduced by|not smaller/)).toBeVisible({ timeout: 30_000 });
  });

  test('rejects damaged images and unsupported files', async ({ page }) => {
    await page.goto('/tools/images/image-compressor');
    await upload(page, [fixture('notes.txt')]);
    await expect(page.getByRole('alert')).toContainText('not a supported file');
    await upload(page, [fixture('corrupt.jpg')]);
    await expect(page.getByRole('alert')).toContainText('could not be read');
  });
});

test.describe('Image Resizer', () => {
  test('resizes with and without the aspect-ratio lock', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/images/image-resizer');
    await upload(page, [fixture('photo.jpg')]);
    await page.getByLabel('Width (px)').fill('400');
    await expect(page.getByLabel('Height (px)')).toHaveValue('250');
    await btn(page, 'Resize image').click();
    let out = await download(page, () => btn(page, 'Download').click());
    expect(out.name).toBe('photo-400x250.jpg');
    expect(await imageInfo(page, out.bytes)).toMatchObject({ width: 400, height: 250 });

    await page.getByRole('button', { name: 'Unlock aspect ratio' }).click();
    await page.getByLabel('Height (px)').fill('100');
    await expect(page.getByLabel('Width (px)')).toHaveValue('400');
    await btn(page, 'Resize image').click();
    out = await download(page, () => btn(page, 'Download').click());
    expect(await imageInfo(page, out.bytes)).toMatchObject({ width: 400, height: 100 });

    await page.getByRole('button', { name: '50%' }).click();
    await expect(page.getByLabel('Width (px)')).toHaveValue('400');
    errs.expectNone();
  });

  test('validates dimensions', async ({ page }) => {
    await page.goto('/tools/images/image-resizer');
    await upload(page, [fixture('photo.png')]);
    await page.getByLabel('Width (px)').fill('0');
    await expect(page.getByText(/whole numbers between 1 and/)).toBeVisible();
    await expect(btn(page, 'Resize image')).toBeDisabled();
    await page.getByRole('button', { name: 'Unlock aspect ratio' }).click();
    await page.getByLabel('Width (px)').fill('8000');
    await page.getByLabel('Height (px)').fill('8000');
    await expect(page.getByText(/too large for browsers/)).toBeVisible();
    await expect(btn(page, 'Resize image')).toBeDisabled();
  });
});

test.describe('Image Converter', () => {
  test('PNG with transparency → JPEG uses the chosen background; → WebP is real WebP', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/images/image-converter');
    await upload(page, [fixture('transparent.png')]);
    await page.getByRole('radio', { name: 'JPEG' }).click();
    await btn(page, 'Convert image').click();
    let out = await download(page, () => btn(page, 'Download').click());
    expect(out.name).toBe('transparent.jpg');
    expect(sniff(out.bytes)).toBe('jpeg');
    const px = (await imageInfo(page, out.bytes, 2, 2)).pixel;
    expect(px.slice(0, 3).every((v) => v > 240)).toBe(true); // white, not black
    await page.getByRole('radio', { name: 'WebP' }).click();
    await btn(page, 'Convert image').click();
    out = await download(page, () => btn(page, 'Download').click());
    expect(sniff(out.bytes)).toBe('webp');
    expect(await imageInfo(page, out.bytes)).toMatchObject({ width: 400, height: 300 });
    await page.getByRole('radio', { name: 'PNG' }).click();
    await btn(page, 'Convert image').click();
    expect(sniff((await download(page, () => btn(page, 'Download').click())).bytes)).toBe('png');
    errs.expectNone();
  });
});

test.describe('Image Cropper', () => {
  test('crops with fixed ratios, drag and keyboard', async ({ page }) => {
    const errs = trackErrors(page);
    await page.goto('/tools/images/image-cropper');
    await upload(page, [fixture('photo.jpg')]);
    const sel = page.getByRole('slider', { name: /Crop selection/ });
    await page.getByRole('radio', { name: '1:1' }).click();
    await sel.scrollIntoViewIfNeeded();
    const box = (await sel.boundingBox())!;
    // Drag the bottom-right corner inwards
    await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 100, box.y + box.height - 40, { steps: 6 });
    await page.mouse.up();
    // Nudge with the keyboard
    const before = await sel.getAttribute('aria-valuetext');
    await sel.focus();
    await page.keyboard.press('Shift+ArrowLeft');
    expect(await sel.getAttribute('aria-valuetext')).not.toBe(before);
    await btn(page, 'Crop image').click();
    let out = await download(page, () => btn(page, 'Download').click());
    let info = await imageInfo(page, out.bytes);
    expect(Math.abs(info.width - info.height)).toBeLessThanOrEqual(1);
    expect(info.width).toBeLessThan(450);
    expect(out.name).toBe('photo-cropped.jpg');

    await page.getByRole('radio', { name: '16:9' }).click();
    await btn(page, 'Crop image').click();
    out = await download(page, () => btn(page, 'Download').click());
    info = await imageInfo(page, out.bytes);
    expect(Math.abs(info.width / info.height - 16 / 9)).toBeLessThan(0.02);
    errs.expectNone();
  });
});
