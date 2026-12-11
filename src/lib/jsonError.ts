/**
 * Finds the character offset of the first JSON syntax error. Used to show line/column
 * when the browser's JSON.parse message doesn't include a position. Returns -1 if valid.
 */
export function findJsonErrorOffset(src: string): number {
  let i = 0;
  class Fail {
    constructor(public at: number) {}
  }
  const ws = () => {
    while (i < src.length && ' \t\n\r'.includes(src[i])) i++;
  };
  const fail = (): never => {
    throw new Fail(i);
  };
  const lit = (word: string) => {
    for (const ch of word) {
      if (src[i] !== ch) fail();
      i++;
    }
  };
  const str = () => {
    i++; // opening quote
    while (i < src.length) {
      const c = src[i];
      if (c === '"') return void i++;
      if (c === '\\') {
        i++;
        if ('"\\/bfnrt'.includes(src[i])) i++;
        else if (src[i] === 'u' && /^[0-9a-fA-F]{4}$/.test(src.slice(i + 1, i + 5))) i += 5;
        else fail();
      } else if (c.charCodeAt(0) < 0x20) fail();
      else i++;
    }
    fail();
  };
  const num = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
    if (!m) fail();
    i += m![0].length;
  };
  const value = (): void => {
    ws();
    const c = src[i];
    if (c === '{') {
      i++;
      ws();
      if (src[i] === '}') return void i++;
      for (;;) {
        ws();
        if (src[i] !== '"') fail();
        str();
        ws();
        if (src[i] !== ':') fail();
        i++;
        value();
        ws();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === '}') return void i++;
        fail();
      }
    }
    if (c === '[') {
      i++;
      ws();
      if (src[i] === ']') return void i++;
      for (;;) {
        value();
        ws();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === ']') return void i++;
        fail();
      }
    }
    if (c === '"') return str();
    if (c === 't') return lit('true');
    if (c === 'f') return lit('false');
    if (c === 'n') return lit('null');
    if (c === '-' || (c >= '0' && c <= '9')) return num();
    fail();
  };
  try {
    value();
    ws();
    if (i < src.length) fail();
    return -1;
  } catch (e) {
    return e instanceof Fail ? Math.min(e.at, src.length) : -1;
  }
}
