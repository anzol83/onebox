import { findJsonErrorOffset } from './jsonError';

export type JsonCheck = { ok: true } | { ok: false; message: string; line?: number; column?: number };

function lineCol(input: string, offset: number) {
  const before = input.slice(0, offset);
  return { line: before.split('\n').length, column: before.length - before.lastIndexOf('\n') };
}

/** Validates JSON and returns a readable error with line/column when invalid. */
export function checkJson(input: string): JsonCheck {
  if (!input.trim()) return { ok: false, message: 'Please enter some JSON first.' };
  try {
    JSON.parse(input);
    return { ok: true };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const offset = findJsonErrorOffset(input);
    const message = raw
      .replace(/^JSON\.parse: /, '')
      .replace(/, (\.\.\.)?".*" is not valid JSON$/s, '')
      .replace(/ in JSON at position \d+.*$/s, '')
      .replace(/\s*\(line \d+ column \d+\)$/, '');
    return offset >= 0 ? { ok: false, message, ...lineCol(input, offset) } : { ok: false, message };
  }
}

/**
 * Re-indents or minifies VALID JSON by working on the original text rather than a parsed
 * object. This keeps every value exactly as written: large integers (beyond 2^53), number
 * formatting like 1.0 or 1e3, duplicate keys and key order are all preserved.
 */
export function reformatJson(input: string, indent: string | null): string {
  let out = '';
  let level = 0;
  let i = 0;
  const nl = () => (indent === null ? '' : '\n' + indent.repeat(level));
  const nextSignificant = (from: number) => {
    let j = from;
    while (j < input.length && ' \t\n\r'.includes(input[j])) j++;
    return input[j];
  };
  while (i < input.length) {
    const c = input[i];
    if (c === '"') {
      let j = i + 1;
      while (j < input.length && input[j] !== '"') j += input[j] === '\\' ? 2 : 1;
      out += input.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (' \t\n\r'.includes(c)) {
      i++;
      continue;
    }
    if (c === '{' || c === '[') {
      const close = c === '{' ? '}' : ']';
      if (nextSignificant(i + 1) === close) {
        out += c + close;
        i = input.indexOf(close, i + 1) + 1;
        continue;
      }
      level++;
      out += c + nl();
    } else if (c === '}' || c === ']') {
      level--;
      out += nl() + c;
    } else if (c === ',') {
      out += ',' + nl();
    } else if (c === ':') {
      out += indent === null ? ':' : ': ';
    } else {
      out += c;
    }
    i++;
  }
  return out;
}
