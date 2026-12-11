import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import securityHeaders from '../../security-headers.json';
import { brand } from '../../src/config/brand';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('configuration', () => {
  it('vercel.json sends the same security headers as local preview', () => {
    const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
    const all = vercel.headers.find((h: { source: string }) => h.source === '/(.*)').headers;
    expect(Object.fromEntries(all.map((h: { key: string; value: string }) => [h.key, h.value]))).toEqual(securityHeaders);
  });
  it('the CSP allows no inline or remote scripts', () => {
    const csp = securityHeaders['Content-Security-Policy'];
    expect(csp).toMatch(/script-src 'self'/);
    expect(csp).not.toMatch(/'unsafe-inline'|'unsafe-eval'|https?:/);
  });
  it('the brand name is not hardcoded outside the brand config', () => {
    const offenders = files(join(root, 'src'))
      .filter((f) => /\.(tsx?|css)$/.test(f) && !f.endsWith(join('config', 'brand.ts')))
      .filter((f) => readFileSync(f, 'utf8').includes(brand.name));
    expect(offenders).toEqual([]);
    expect(readFileSync(join(root, 'index.html'), 'utf8')).not.toContain(brand.name);
  });
  it('no server secret names are referenced in client code', () => {
    const offenders = files(join(root, 'src')).filter((f) => /OPENAI_API_KEY|ANTHROPIC_API_KEY|process\.env/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
