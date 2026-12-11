/** Cryptographically secure password generation (unit tested). */

export const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?/~',
} as const;

export const AMBIGUOUS = /[O0Il1|]/g;

export function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % max;
}

export function generatePassword(length: number, sets: PasswordSet[], avoidAmbiguous: boolean): string {
  const pools = sets.map((k) => (avoidAmbiguous ? SETS[k].replace(AMBIGUOUS, '') : SETS[k]));
  const all = pools.join('');
  // Guarantee at least one character from each selected set, then fill and shuffle.
  const chars = pools.map((p) => p[randomInt(p.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export type PasswordSet = keyof typeof SETS;

export function passwordStrength(length: number, poolSize: number): { bits: number; label: 'Weak' | 'Fair' | 'Strong' | 'Very strong' } {
  const bits = poolSize > 1 ? length * Math.log2(poolSize) : 0;
  const label = bits < 40 ? 'Weak' : bits < 60 ? 'Fair' : bits < 80 ? 'Strong' : 'Very strong';
  return { bits, label };
}
