import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fixture, makePdf, upload } from './helpers';

const sitemap = readFileSync(new URL('../../dist/sitemap.xml', import.meta.url), 'utf8');
const ROUTES = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const overflow = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`no horizontal overflow on any page at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route);
      expect(await overflow(page), `${route} @ ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test('mobile: menu, and tools with loaded files stay within the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'All Tools' }).click();
  await expect(page).toHaveURL(/\/tools$/);
  await expect(page.getByRole('navigation', { name: 'Mobile' })).toHaveCount(0);

  const pdf = await makePdf('a-very-long-file-name-that-should-truncate-nicely-on-small-screens.pdf', [[300, 400], [300, 400]]);
  await page.goto('/tools/pdf/merge-pdf');
  await upload(page, [pdf, pdf]);
  await expect(page.getByText('2 files · 4 pages')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto('/tools/pdf/split-pdf');
  await upload(page, [pdf]);
  await expect(page.getByLabel('Page ranges')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto('/tools/images/image-cropper');
  await upload(page, [fixture('photo.jpg')]);
  await expect(page.getByRole('slider', { name: /Crop selection/ })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto('/tools/text/text-diff');
  await page.getByLabel('Original text').fill('a'.repeat(400));
  await page.getByLabel('Changed text').fill('b'.repeat(400));
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto('/');
  await page.getByRole('button', { name: 'Search tools' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});
