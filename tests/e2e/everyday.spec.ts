import { expect, test, type Page } from '@playwright/test';
import jsQR from 'jsqr';
import { btn, download, sniff, trackErrors } from './helpers';

async function decodeQr(page: Page, png: Buffer) {
  const { width, height, data } = await page.evaluate(async (b64) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin]));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    return { width: bmp.width, height: bmp.height, data: Array.from(ctx.getImageData(0, 0, bmp.width, bmp.height).data) };
  }, png.toString('base64'));
  return { width, code: jsQR(Uint8ClampedArray.from(data), width, height) };
}

test('QR Code Generator: downloads a PNG that decodes to the exact text, with custom colours', async ({ page }) => {
  const errs = trackErrors(page);
  await page.goto('/tools/everyday/qr-generator');
  const text = 'https://example.com/path?q=héllo&x=1';
  await page.getByLabel('Text or URL').fill(text);
  // Typing a hex colour character by character works
  const hex = page.getByLabel('Foreground colour hex code');
  await hex.fill('');
  await hex.pressSequentially('#1a3c8f');
  await expect(page.locator('#qr-fg')).toHaveValue('#1a3c8f');
  const out = await download(page, () => btn(page, 'Download PNG').click());
  expect(out.name).toBe('qr-code.png');
  expect(sniff(out.bytes)).toBe('png');
  const { width, code } = await decodeQr(page, out.bytes);
  expect(width).toBe(512);
  expect(code?.data).toBe(text);
  await btn(page, 'Copy image').click();
  await expect(page.getByText(/Copied|Copy not allowed/)).toBeVisible();
  errs.expectNone();
});

test('QR Code Generator: warns about low contrast and handles empty/oversized input', async ({ page }) => {
  await page.goto('/tools/everyday/qr-generator');
  await expect(btn(page, 'Download PNG')).toBeDisabled(); // default "https://" only
  await page.getByLabel('Text or URL').fill('hello');
  await page.getByLabel('Foreground colour hex code').fill('#eeeeee');
  await expect(page.getByText(/low contrast/)).toBeVisible();
  await page.getByRole('radio', { name: 'H' }).click();
  await page.getByLabel('Text or URL').fill('x'.repeat(2000));
  await expect(page.getByRole('alert')).toContainText('too long to fit');
  await expect(btn(page, 'Download PNG')).toBeDisabled();
});

test('Password Generator: typed length, character sets, copy, never stored', async ({ page }) => {
  await page.goto('/tools/everyday/password-generator');
  const out = page.getByLabel('Generated password');
  await expect(out).toHaveText(/^.{20}$/);
  const len = page.getByLabel('Length', { exact: true });
  await len.fill('');
  await len.pressSequentially('32'); // must not jump to 4 then 42
  await expect(len).toHaveValue('32');
  await expect(out).toHaveText(/^.{32}$/);
  await page.getByRole('switch', { name: /Uppercase/ }).click();
  await page.getByRole('switch', { name: /Symbols/ }).click();
  await expect(out).toHaveText(/^[a-z0-9]{32}$/);
  const first = await out.innerText();
  await page.getByRole('button', { name: 'Generate new password' }).click();
  await expect(out).not.toHaveText(first);
  await btn(page, 'Copy').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await out.innerText());
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).not.toContain(await out.innerText());
  for (const name of ['Lowercase', 'Numbers']) await page.getByRole('switch', { name: new RegExp(name) }).click();
  await expect(page.getByRole('alert')).toContainText('Select at least one character type');
  await len.fill('2');
  await expect(page.getByText('Choose a length from 4 to 128.')).toBeVisible();
});

test('Percentage Calculator: all three calculations and validation', async ({ page }) => {
  await page.goto('/tools/everyday/percentage-calculator');
  const card = (title: string) => page.locator('section.card', { has: page.getByRole('heading', { name: title, exact: true }) });
  const c1 = card('What is X% of Y?');
  const c2 = card('X is what % of Y?');
  const c3 = card('Percentage increase/decrease');
  await page.locator('#p1a').fill('15');
  await page.locator('#p1b').fill('1,200');
  await expect(c1).toContainText('180');
  await page.locator('#p2a').fill('30');
  await page.locator('#p2b').fill('120');
  await expect(c2).toContainText('25%');
  await page.locator('#p3a').fill('80');
  await page.locator('#p3b').fill('60');
  await expect(c3).toContainText('-25%');
  await expect(c3).toContainText('decrease');
  await page.locator('#p2b').fill('0');
  await expect(c2).toContainText('cannot be zero');
  await page.locator('#p1a').fill('abc');
  await expect(c1).toContainText('valid numbers');
  await c1.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('#p1a')).toHaveValue('');
});

test('Age Calculator: exact age, month-end edge case and future dates', async ({ page }) => {
  await page.goto('/tools/everyday/age-calculator');
  await page.getByLabel('Date of birth').fill('1990-05-15');
  await page.getByLabel('Age on').fill('2026-12-10');
  await expect(page.getByText('36 years, 6 months, 25 days')).toBeVisible();
  await page.getByLabel('Date of birth').fill('2000-01-31');
  await page.getByLabel('Age on').fill('2000-03-01');
  await expect(page.getByText('0 years, 1 month, 1 day')).toBeVisible();
  await page.getByLabel('Date of birth').fill('2999-01-01');
  await expect(page.getByRole('alert')).toContainText('cannot be in the future');
  await page.getByLabel('Date of birth').fill('2010-06-01');
  await page.getByLabel('Age on').fill('2005-01-01');
  await expect(page.getByRole('alert')).toContainText('must be on or after');
});
