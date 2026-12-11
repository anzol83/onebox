import { expect, test } from '@playwright/test';
import { btn, download, trackErrors } from './helpers';

const clipboard = (page: import('@playwright/test').Page) => page.evaluate(() => navigator.clipboard.readText());

test('Case Converter converts and copies', async ({ page }) => {
  const errs = trackErrors(page);
  await page.goto('/tools/text/case-converter');
  await page.getByLabel('Input').fill('the lord of the rings. a tale of two cities');
  const out = page.getByLabel('Output');
  await page.getByRole('radio', { name: 'Title Case' }).click();
  await expect(out).toHaveValue('The Lord of the Rings. A Tale of Two Cities');
  await page.getByRole('radio', { name: 'Sentence case' }).click();
  await expect(out).toHaveValue('The lord of the rings. A tale of two cities');
  await page.getByRole('radio', { name: 'UPPERCASE' }).click();
  await expect(out).toHaveValue('THE LORD OF THE RINGS. A TALE OF TWO CITIES');
  await page.getByRole('radio', { name: 'lowercase' }).click();
  await page.getByRole('radio', { name: 'aLtErNaTiNg' }).click();
  await expect(out).toHaveValue(/^tHe LoRd/);
  await btn(page, 'Copy').click();
  expect(await clipboard(page)).toMatch(/^tHe LoRd/);
  await btn(page, 'Use as input').click();
  await expect(page.getByLabel('Input')).toHaveValue(/^tHe LoRd/);
  errs.expectNone();
});

test('Text Cleaner applies only selected operations', async ({ page }) => {
  await page.goto('/tools/text/text-cleaner');
  await page.getByLabel('Input').fill('  a   b  \n\n  a   b  \nc\n\n');
  await page.getByRole('switch', { name: /Remove empty lines/ }).click();
  await page.getByRole('switch', { name: /Remove duplicate lines/ }).click();
  await expect(page.getByLabel('Cleaned text')).toHaveValue('a b\nc');
  await page.getByRole('switch', { name: /Remove extra spaces/ }).click();
  await expect(page.getByLabel('Cleaned text')).toHaveValue('a   b\nc');
  await btn(page, 'Copy').click();
  expect(await clipboard(page)).toBe('a   b\nc');
});

test('Text Diff highlights changes, detects identical text and clears', async ({ page }) => {
  await page.goto('/tools/text/text-diff');
  await page.getByLabel('Original text').fill('the quick brown fox');
  await page.getByLabel('Changed text').fill('the slow brown dog');
  await btn(page, 'Compare').click();
  await expect(page.locator('ins')).toHaveText(['slow', 'dog']);
  await expect(page.locator('del')).toHaveText(['quick', 'fox']);
  await expect(page.getByText('+2 words')).toBeVisible();
  await page.getByRole('radio', { name: 'Line' }).click();
  await page.getByLabel('Changed text').fill('the quick brown fox');
  await btn(page, 'Compare').click();
  await expect(page.getByText('The two texts are identical.')).toBeVisible();
  await btn(page, 'Clear both').click();
  await expect(page.getByLabel('Original text')).toHaveValue('');
  await expect(btn(page, 'Compare')).toBeDisabled();
});

test('JSON Formatter formats, minifies, preserves big numbers, and locates errors', async ({ page }) => {
  const errs = trackErrors(page);
  await page.goto('/tools/developer/json-formatter');
  const input = page.getByLabel('JSON input');
  const out = page.getByLabel('Output');
  await input.fill('{"id":12345678901234567890,"a":[1,2],"e":{}}');
  await btn(page, 'Format').click();
  await expect(out).toHaveValue('{\n  "id": 12345678901234567890,\n  "a": [\n    1,\n    2\n  ],\n  "e": {}\n}');
  await page.getByLabel('Indentation').selectOption('4');
  await btn(page, 'Format').click();
  await expect(out).toHaveValue(/^\{\n {4}"id"/);
  await btn(page, 'Minify').click();
  await expect(out).toHaveValue('{"id":12345678901234567890,"a":[1,2],"e":{}}');
  const dl = await download(page, () => btn(page, 'Download').click());
  expect(dl.bytes.toString()).toBe('{"id":12345678901234567890,"a":[1,2],"e":{}}');
  await input.fill('{\n  "a": 1,\n  "b": ,\n}');
  await btn(page, 'Validate').click();
  await expect(page.getByRole('alert')).toContainText('line 3, column 8');
  await expect(out).toHaveValue('');
  await input.fill('');
  await btn(page, 'Format').click();
  await expect(page.getByRole('alert')).toContainText('Please enter some JSON first.');
  errs.expectNone();
});

test('Base64 handles Unicode, URL-safe output and invalid input', async ({ page }) => {
  await page.goto('/tools/developer/base64');
  await page.getByLabel('Text', { exact: true }).fill('Héllo 👋 世界');
  await expect(page.getByLabel('Base64', { exact: true })).toHaveValue('SMOpbGxvIPCfkYsg5LiW55WM');
  await btn(page, 'Swap').click();
  await expect(page.getByLabel('Decoded text')).toHaveValue('Héllo 👋 世界');
  await page.getByLabel('Base64', { exact: true }).fill('abc$%');
  await expect(page.getByRole('alert')).toContainText('not valid Base64');
  await page.getByRole('radio', { name: 'Encode' }).click();
  await page.getByLabel('Text', { exact: true }).fill('???>>>');
  await page.getByRole('switch', { name: /URL-safe/ }).click();
  await expect(page.getByLabel('Base64', { exact: true })).toHaveValue('Pz8_Pj4-');
});

test('URL Encoder encodes components/full URLs and explains bad input', async ({ page }) => {
  await page.goto('/tools/developer/url-encoder');
  await page.getByLabel('Input').fill('a b&c=d/é');
  await expect(page.getByLabel('Output')).toHaveValue('a%20b%26c%3Dd%2F%C3%A9');
  await page.getByRole('switch', { name: /Full URL/ }).click();
  await page.getByLabel('Input').fill('https://x.test/a b?q=1&r=é');
  await expect(page.getByLabel('Output')).toHaveValue('https://x.test/a%20b?q=1&r=%C3%A9');
  await page.getByRole('radio', { name: 'Decode' }).click();
  await page.getByLabel('Input').fill('100%zz');
  await expect(page.getByRole('alert')).toContainText('two hex digits');
  await page.getByLabel('Input').fill('a+b%20c');
  await expect(page.getByLabel('Output')).toHaveValue('a b c');
});

test('UUID Generator makes valid unique v4 UUIDs and copies them', async ({ page }) => {
  await page.goto('/tools/developer/uuid-generator');
  await page.getByLabel('How many').fill('25');
  await btn(page, 'Generate').click();
  const codes = await page.locator('main ul code').allInnerTexts();
  expect(codes).toHaveLength(25);
  expect(new Set(codes).size).toBe(25);
  for (const c of codes) expect(c).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  await btn(page, 'Copy all').click();
  expect((await clipboard(page)).split('\n')).toEqual(codes);
  await page.getByRole('button', { name: 'Copy UUID 3' }).click();
  expect(await clipboard(page)).toBe(codes[2]);
  await page.getByRole('switch', { name: 'Uppercase' }).click();
  await page.getByRole('switch', { name: 'No hyphens' }).click();
  await expect(page.locator('main ul code').first()).toHaveText(/^[0-9A-F]{32}$/);
  for (const bad of ['0', '501', '2.5']) {
    await page.getByLabel('How many').fill(bad);
    await expect(btn(page, 'Generate')).toBeDisabled();
  }
});
