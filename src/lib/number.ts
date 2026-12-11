/**
 * Parses a number typed by a person. Accepts "1234.5", "1,234.5", "1 234,5", "-3", "2e3",
 * and a comma as decimal separator when it can't be a thousands separator ("1,5" → 1.5).
 * Returns null for empty input and NaN for anything that isn't a number.
 */
export function parseNumberInput(raw: string): number | null {
  let v = raw.trim().replace(/[\s  ']/g, '').replace(/^−/, '-');
  if (v === '') return null;
  if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, ''); // 1,234,567.89
  else if (/^[-+]?\d{1,3}(\.\d{3})+,\d+$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); // 1.234.567,89
  else if (/^[-+]?\d*,\d+$/.test(v)) v = v.replace(',', '.'); // 1,5
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v)) return NaN;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}
