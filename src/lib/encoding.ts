/** Base64 and URL encoding helpers with Unicode support and clear errors (unit tested). */

export function encodeBase64(text: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export function decodeBase64(input: string): string {
  let s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!s) return '';
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('Input contains characters that are not valid Base64.');
  if (s.length % 4 === 1) throw new Error('Input length is not valid for Base64.');
  s = s.padEnd(s.length + ((4 - (s.length % 4)) % 4), '=');
  let bin: string;
  try {
    bin = atob(s);
  } catch {
    throw new Error('Input is not valid Base64.');
  }
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Decoded data is binary, not UTF-8 text, so it cannot be shown here.');
  }
}

export function decodeUrl(input: string, plusAsSpace: boolean): string {
  const s = plusAsSpace ? input.replace(/\+/g, ' ') : input;
  try {
    return decodeURIComponent(s);
  } catch {
    const bad = s.match(/%(?![0-9A-Fa-f]{2})|%[0-9A-Fa-f]{2}/g);
    throw new Error(
      bad && /%(?![0-9A-Fa-f]{2})/.test(s)
        ? 'Input contains a “%” that is not followed by two hex digits.'
        : 'Input contains an invalid percent-encoded UTF-8 sequence.',
    );
  }
}
