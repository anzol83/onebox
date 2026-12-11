/** Calendar-correct date arithmetic using plain Y/M/D (no time zones, no DST). */
export interface YMD {
  y: number;
  m: number; // 1-12
  d: number;
}

export function parseISODate(s: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const ymd = { y: +m[1], m: +m[2], d: +m[3] };
  if (ymd.m < 1 || ymd.m > 12 || ymd.d < 1 || ymd.d > daysInMonth(ymd.y, ymd.m)) return null;
  return ymd;
}

export function toISO({ y, m, d }: YMD): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function todayYMD(): YMD {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function compare(a: YMD, b: YMD): number {
  return a.y - b.y || a.m - b.m || a.d - b.d;
}

function dayNumber({ y, m, d }: YMD): number {
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function daysBetween(a: YMD, b: YMD): number {
  return Math.round(dayNumber(b) - dayNumber(a));
}

/** Adds months, clamping the day to the end of the target month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: YMD, months: number): YMD {
  const total = date.y * 12 + (date.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { y, m, d: Math.min(date.d, daysInMonth(y, m)) };
}

/** Exact age as years, months and days from `from` to `to` (to >= from). */
export function diffYMD(from: YMD, to: YMD): { years: number; months: number; days: number } {
  let months = (to.y - from.y) * 12 + (to.m - from.m);
  if (compare(addMonths(from, months), to) > 0) months--;
  const anchor = addMonths(from, months);
  return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(anchor, to) };
}

export function nextBirthday(dob: YMD, from: YMD): YMD {
  for (let y = from.y; ; y++) {
    const candidate = { y, m: dob.m, d: Math.min(dob.d, daysInMonth(y, dob.m)) };
    if (compare(candidate, from) >= 0) return candidate;
  }
}
