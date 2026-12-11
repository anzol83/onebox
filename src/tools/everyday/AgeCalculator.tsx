import { useMemo, useState } from 'react';
import { Cake, RotateCcw } from 'lucide-react';
import { Stat } from '../../components/ui/Stat';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/Feedback';
import { compare, daysBetween, diffYMD, nextBirthday, parseISODate, toISO, todayYMD } from '../../lib/date';
import { pluralize } from '../../lib/format';

export default function AgeCalculator() {
  const today = toISO(todayYMD());
  const [dob, setDob] = useState('');
  const [asOf, setAsOf] = useState(today);

  const result = useMemo(() => {
    if (!dob) return null;
    const b = parseISODate(dob);
    const t = parseISODate(asOf);
    if (!b) return { error: 'Please enter a valid date of birth.' };
    if (!t) return { error: 'Please enter a valid “age on” date.' };
    if (b.y < 1800) return { error: 'Please enter a date of birth after the year 1800.' };
    if (compare(b, todayYMD()) > 0) return { error: 'Date of birth cannot be in the future.' };
    if (compare(b, t) > 0) return { error: 'The “age on” date must be on or after the date of birth.' };
    const age = diffYMD(b, t);
    const totalDays = daysBetween(b, t);
    const next = nextBirthday(b, t);
    const untilNext = daysBetween(t, next);
    const weekday = new Date(Date.UTC(b.y, b.m - 1, b.d)).toLocaleDateString(undefined, { weekday: 'long', timeZone: 'UTC' });
    return { age, totalDays, untilNext, weekday, totalMonths: age.years * 12 + age.months };
  }, [dob, asOf]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card grid gap-4 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6">
        <div>
          <label htmlFor="dob" className="label">Date of birth</label>
          <input id="dob" type="date" className="input" value={dob} max={today} min="1800-01-01" onChange={(e) => setDob(e.target.value)} />
        </div>
        <div>
          <label htmlFor="asof" className="label">Age on</label>
          <input id="asof" type="date" className="input" value={asOf} onChange={(e) => setAsOf(e.target.value || today)} />
        </div>
        <Button onClick={() => { setDob(''); setAsOf(today); }} disabled={!dob && asOf === today}><RotateCcw className="size-4" aria-hidden /> Reset</Button>
      </div>
      <div aria-live="polite">
        {!result ? (
          <p className="rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-muted">Enter a date of birth to calculate the exact age.</p>
        ) : 'error' in result ? (
          <ErrorMessage>{result.error}</ErrorMessage>
        ) : (
          <div className="space-y-3">
            <div className="card p-5 text-center sm:p-6">
              <p className="text-sm text-muted">Age</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                {pluralize(result.age.years, 'year')}, {pluralize(result.age.months, 'month')}, {pluralize(result.age.days, 'day')}
              </p>
              <p className="mt-2 text-sm text-muted">Born on a {result.weekday}.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Total months" value={result.totalMonths.toLocaleString()} />
              <Stat label="Total weeks" value={Math.floor(result.totalDays / 7).toLocaleString()} />
              <Stat label="Total days" value={result.totalDays.toLocaleString()} />
              <Stat
                label="Next birthday"
                value={result.untilNext === 0 ? <span className="inline-flex items-center gap-1.5"><Cake className="size-5" /> Today</span> : pluralize(result.untilNext, 'day')}
              />
            </div>
            <p className="text-xs text-faint">Birthdays on 29 February are counted on 28 February in non-leap years.</p>
          </div>
        )}
      </div>
    </div>
  );
}
