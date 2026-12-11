import { describe, expect, it } from 'vitest';
import { decodeBase64, decodeUrl, encodeBase64 } from '../../src/lib/encoding';

describe('base64', () => {
  it('encodes Unicode as UTF-8 and round-trips', () => {
    const s = 'Héllo 👋 世界';
    expect(encodeBase64(s)).toBe(Buffer.from(s, 'utf8').toString('base64'));
    expect(decodeBase64(encodeBase64(s))).toBe(s);
  });
  it('supports URL-safe alphabet without padding, and decodes it', () => {
    const s = '???>>>';
    const urlSafe = encodeBase64(s, true);
    expect(urlSafe).not.toMatch(/[+/=]/);
    expect(decodeBase64(urlSafe)).toBe(s);
  });
  it('handles large input', () => {
    const s = 'x'.repeat(300_000);
    expect(decodeBase64(encodeBase64(s))).toBe(s);
  });
  it('ignores whitespace and accepts missing padding', () => {
    expect(decodeBase64('SGVs\nbG8')).toBe('Hello');
  });
  it('rejects invalid input with clear messages', () => {
    expect(() => decodeBase64('abc$%')).toThrow(/not valid Base64/);
    expect(() => decodeBase64('A')).toThrow(/length/);
    expect(() => decodeBase64(Buffer.from([0xff, 0xfe, 0x00]).toString('base64'))).toThrow(/binary/);
  });
});

describe('url decode', () => {
  it('decodes percent-encoding and optional plus-as-space', () => {
    expect(decodeUrl('a+b%20c', true)).toBe('a b c');
    expect(decodeUrl('a+b%20c', false)).toBe('a+b c');
    expect(decodeUrl('%C3%A9', false)).toBe('é');
  });
  it('explains malformed input', () => {
    expect(() => decodeUrl('100%zz', false)).toThrow(/two hex digits/);
    expect(() => decodeUrl('%E0%A4%A', false)).toThrow();
    expect(() => decodeUrl('%C3', false)).toThrow(/invalid percent-encoded/);
  });
});
