import { describe, expect, it } from 'vitest';
import { checkJson, reformatJson } from '../../src/lib/json';
import { findJsonErrorOffset } from '../../src/lib/jsonError';

describe('JSON validation', () => {
  it('accepts valid JSON', () => {
    expect(checkJson('{"a":[1,2,{"b":null}],"c":"x"}')).toEqual({ ok: true });
    expect(checkJson('  42  ')).toEqual({ ok: true });
  });
  it('reports line and column of the first error', () => {
    expect(checkJson('{\n  "a": 1,\n  "b": ,\n}')).toMatchObject({ ok: false, line: 3, column: 8 });
    expect(checkJson('{"a": 1,}')).toMatchObject({ ok: false, line: 1, column: 9 });
    expect(checkJson("{'a': 1}")).toMatchObject({ ok: false, line: 1, column: 2 });
    expect(checkJson('[1, 2')).toMatchObject({ ok: false, line: 1, column: 6 });
    expect(checkJson('{"a": tru}')).toMatchObject({ ok: false, line: 1 });
  });
  it('rejects empty input with a helpful message', () => {
    expect(checkJson('  ')).toMatchObject({ ok: false, message: 'Please enter some JSON first.' });
  });
  it('error locator agrees with JSON.parse on many inputs', () => {
    const samples = ['{}', '[]', '"\\u12"', '01', '-', '1.', '{"a"}', '{"a":1 "b":2}', '[1,]', 'nul', '"\t"', '{"a":"b\\q"}', '[1e5, -0.5, 2E-3]'];
    for (const s of samples) {
      let valid = true;
      try { JSON.parse(s); } catch { valid = false; }
      expect(findJsonErrorOffset(s) === -1, s).toBe(valid);
    }
  });
});

describe('JSON formatting', () => {
  it('matches JSON.stringify for ordinary input', () => {
    const src = '{"a":1,"b":[1,2,{"c":"d"}],"e":{},"f":[],"g":"x, y: {z}"}';
    expect(reformatJson(src, '  ')).toBe(JSON.stringify(JSON.parse(src), null, 2));
    expect(reformatJson(src, null)).toBe(JSON.stringify(JSON.parse(src)));
    expect(reformatJson(src, '\t')).toBe(JSON.stringify(JSON.parse(src), null, '\t'));
  });
  it('preserves big integers, number formatting and duplicate keys exactly', () => {
    const src = '{"id": 12345678901234567890, "n": 1.0, "e": 1E3, "k": 1, "k": 2}';
    const out = reformatJson(src, '  ');
    expect(out).toContain('12345678901234567890');
    expect(out).toContain('"n": 1.0');
    expect(out).toContain('"e": 1E3');
    expect(out.match(/"k"/g)).toHaveLength(2);
  });
  it('keeps escaped quotes and whitespace inside strings', () => {
    const src = '{ "s" : "a \\" b  {  } , : " }';
    expect(reformatJson(src, null)).toBe('{"s":"a \\" b  {  } , : "}');
  });
  it('handles empty containers with inner whitespace', () => {
    expect(reformatJson('{ "a" : [ ] , "b" : {\n } }', '  ')).toBe('{\n  "a": [],\n  "b": {}\n}');
  });
});
