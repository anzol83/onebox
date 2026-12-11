// Regenerates brand images from src/config/brand.ts: favicon.svg, og-image.png (1200×630)
// and apple-touch-icon.png (180×180). Run after changing the brand: `npm run brand:assets`.
// Uses Playwright's Chromium. Set PW_CHROMIUM_PATH to use an existing Chrome/Chromium binary.
import { createServer } from 'vite';
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const { brand } = await vite.ssrLoadModule('/src/config/brand.ts');
await vite.close();
const { ink, paper, accent } = brand.colors;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const tiles = (fg) => `<rect x="8" y="8" width="7" height="7" rx="2" fill="${fg}"/><rect x="17" y="8" width="7" height="7" rx="2" fill="${fg}" opacity=".55"/><rect x="8" y="17" width="7" height="7" rx="2" fill="${fg}" opacity=".55"/><rect x="17" y="17" width="7" height="7" rx="3.5" fill="${accent}"/>`;
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="9" fill="${ink}"/>${tiles(paper)}</svg>`;
await writeFile('public/favicon.svg', mark + '\n');

const og = `<html><body style="margin:0;width:1200px;height:630px;background:${paper};font-family:system-ui,-apple-system,'Segoe UI',sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box">
<div style="display:flex;align-items:center;gap:20px">${mark.replace('<svg ', '<svg width="72" height="72" ')}
<span style="font-size:44px;font-weight:700;letter-spacing:.08em;color:${ink}">${esc(brand.name)}</span></div>
<div style="font-size:76px;font-weight:600;letter-spacing:-.02em;color:${ink};margin-top:56px;line-height:1.05">${esc(brand.taglineLead)}<br><span style="color:#8c8c95">${esc(brand.taglineTail)}</span></div>
<div style="font-size:30px;color:#5d5d66;margin-top:32px">Free online tools for PDFs, images, text, writing and more.</div></body></html>`;
const icon = `<html><body style="margin:0;width:180px;height:180px;background:${ink};display:grid;place-items:center"><svg viewBox="7 7 18 18" width="120" height="120">${tiles(paper)}</svg></body></html>`;

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(og);
  await page.screenshot({ path: 'public/og-image.png' });
  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(icon);
  await page.screenshot({ path: 'public/apple-touch-icon.png' });
} finally {
  await browser.close();
}
console.log(`[brand] regenerated favicon.svg, og-image.png and apple-touch-icon.png for “${brand.name}”`);
