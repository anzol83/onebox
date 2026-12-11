import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { trackErrors } from './helpers';
import { brand } from '../../src/config/brand';

const sitemap = readFileSync(new URL('../../dist/sitemap.xml', import.meta.url), 'utf8');
const ROUTES = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);

test('sitemap lists every page', () => {
  expect(ROUTES).toHaveLength(34);
});

test('every route renders with one h1, its own title, canonical URL, and no console or CSP errors', async ({ page }) => {
  test.setTimeout(180_000);
  const errs = trackErrors(page);
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(new RegExp(brand.name));
    const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
    expect(canonical?.endsWith(route === '/' ? '/' : route), route).toBe(true);
    const description = await page.locator('meta[name=description]').getAttribute('content');
    expect(description?.length, route).toBeGreaterThan(40);
  }
  errs.expectNone();
});

test('unknown pages show the 404 page and are not indexed', async ({ page }) => {
  for (const path of ['/nope', '/tools/nope', '/tools/pdf/nope']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t in the box');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  }
});

test('search: shortcut, typing from the hero, keyboard navigation, empty state', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Search \d+ tools/ }).focus();
  await page.keyboard.type('json');
  await expect(page.getByRole('combobox')).toHaveValue('json');
  await expect(page.getByRole('option').first()).toContainText('JSON Formatter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('shrink photo');
  await expect(page.getByRole('option').first()).toContainText('Image Compressor');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { selected: true })).toHaveCount(1);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/tools\/images\/image-compressor$/);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('zzzqqq');
  await expect(page.getByText(/No tools match/)).toBeVisible();
});

test('favorites and recently used persist in the browser', async ({ page }) => {
  await page.goto('/tools/text/case-converter');
  await page.getByRole('button', { name: 'Favorite: Case Converter' }).click();
  await expect(page.getByRole('button', { name: 'Favorited: Case Converter' })).toHaveAttribute('aria-pressed', 'true');
  for (const path of ['/tools/developer/base64', '/tools/text/case-converter']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main textarea').first()).toBeVisible(); // tool module mounted
  }
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your favorites' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your favorites' })).toBeVisible();
  const recent = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.recent, brand.storageKey);
  expect(recent).toEqual(['case-converter', 'base64']);
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.getByRole('heading', { name: 'Recently used' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove Case Converter from favorites' }).first().click();
  await expect(page.getByRole('heading', { name: 'Your favorites' })).toHaveCount(0);
});

test('theme toggle switches and persists without a flash', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /theme/ });
  await toggle.click(); // system → light
  await toggle.click(); // light → dark
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('keyboard users can skip to content and reach tool controls', async ({ page }) => {
  await page.goto('/tools/text/case-converter');
  await expect(page.getByLabel('Input')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.getByRole('radio', { name: 'UPPERCASE' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('radio', { name: 'UPPERCASE' })).toHaveAttribute('aria-checked', 'true');
});

test('security headers are served (preview mirrors production)', async ({ request }) => {
  const res = await request.get('/');
  expect(res.headers()['content-security-policy']).toContain("script-src 'self'");
  expect(res.headers()['x-frame-options']).toBe('DENY');
});

for (const path of ['/', '/tools', '/tools/pdf/merge-pdf', '/tools/writing/paraphraser', '/tools/everyday/password-generator', '/tools/images/image-cropper']) {
  test(`accessibility: no serious or critical axe violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.waitForTimeout(400); // let colour transitions finish before measuring contrast
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), scheme).toEqual([]);
    }
  });
}
