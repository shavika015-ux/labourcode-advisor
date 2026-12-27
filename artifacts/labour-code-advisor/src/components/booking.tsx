import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EnquiryForm, emailField, nameField, type FormField } from '@/components/enquiry-form';
import { cn } from '@/lib/utils';

const ZONES = [
  ['Asia/Kolkata', 'IST'], ['Asia/Tokyo', 'JST'], ['Asia/Seoul', 'KST'], ['Europe/Berlin', 'CET'],
  ['Europe/Paris', 'CET'], ['Europe/London', 'UK'], ['America/New_York', 'US Eastern'],
];
/** Call times offered in India, shown to visitors in their own zone. */
const INDIA_SLOTS = ['10:00', '10:30', '12:00', '12:30', '14:00', '14:30', '16:00', '17:30', '18:30', '19:30'];
const DAY = 86_400_000;
const MONTHS_AHEAD = 3;
const fields: FormField[] = [{ ...nameField, half: true }, { ...emailField, half: true }];

const isoIn = (date: Date, zone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const timeIn = (date: Date, zone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const isWeekday = (iso: string) => ![0, 6].includes(utc(iso).getUTCDay());
const label = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(utc(iso));

function slotsFor(iso: string, zone: string) {
  if (!isWeekday(iso)) return [];
  const found = new Set<string>();
  for (const offset of [-1, 0, 1]) {
    const india = new Date(utc(iso).getTime() + offset * DAY).toISOString().slice(0, 10);
    if (!isWeekday(india)) continue;
    for (const slot of INDIA_SLOTS) {
      const at = new Date(`${india}T${slot}:00+05:30`);
      const time = timeIn(at, zone);
      if (isoIn(at, zone) === iso && time >= '07:00' && time <= '20:00') found.add(time);
    }
  }
  return [...found].sort();
}

function firstOpenDay(zone: string) {
  const today = utc(isoIn(new Date(), zone)).getTime();
  for (let i = 1; i < 10; i++) {
    const iso = new Date(today + i * DAY).toISOString().slice(0, 10);
    if (isWeekday(iso)) return iso;
  }
  return new Date(today + DAY).toISOString().slice(0, 10);
}

export function Booking({ topic }: { topic?: string }) {
  const [zone, setZone] = useState(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return ZONES.some(([z]) => z === local) ? local : 'Asia/Kolkata';
  });
  const [day, setDay] = useState(() => firstOpenDay(zone));
  const [month, setMonth] = useState(() => day.slice(0, 7));
  const [time, setTime] = useState<string | null>(null);

  const today = isoIn(new Date(), zone);
  const slots = useMemo(() => slotsFor(day, zone), [day, zone]);
  const zoneName = ZONES.find(([z]) => z === zone)?.[1];
  const [year, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const shift = (n: number) => new Date(Date.UTC(year, m - 1 + n, 1)).toISOString().slice(0, 7);
  const [ty, tm] = today.split('-').map(Number);
  const lastMonth = new Date(Date.UTC(ty, tm - 1 + MONTHS_AHEAD, 1)).toISOString().slice(0, 7);

  const extra = useMemo(
    () => ({ preferredDate: day, preferredTime: time ?? undefined, timezone: zone, service: topic?.slice(0, 160) }),
    [day, time, zone, topic],
  );

  return (
    <section id="book" aria-labelledby="book-title" className="tile p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="book-title" className="text-[22px] font-bold">Book a consultation</h2>
        <label className="flex items-center gap-2 text-[13.5px] font-semibold">
          Time zone
          <select
            data-testid="select-timezone" className="field !w-auto" value={zone}
            onChange={(e) => {
              const next = e.target.value;
              setZone(next);
              setTime(null);
              if (day <= isoIn(new Date(), next)) { const first = firstOpenDay(next); setDay(first); setMonth(first.slice(0, 7)); }
            }}
          >
            {ZONES.map(([z, n]) => <option key={z} value={z}>{z.replace('_', ' ')} ({n})</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-7 md:grid-cols-[1fr_250px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p aria-live="polite" className="font-semibold">{label(`${month}-01`, { month: 'long', year: 'numeric' })}</p>
            <div className="flex gap-1.5">
              <button type="button" aria-label="Previous month" data-testid="button-prev-month" disabled={month <= today.slice(0, 7)} onClick={() => setMonth(shift(-1))} className="grid size-10 place-items-center rounded-lg border border-line disabled:opacity-35"><ChevronLeft size={17} /></button>
              <button type="button" aria-label="Next month" data-testid="button-next-month" disabled={month >= lastMonth} onClick={() => setMonth(shift(1))} className="grid size-10 place-items-center rounded-lg border border-line disabled:opacity-35"><ChevronRight size={17} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[14.5px]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="py-1.5 text-[12.5px] font-semibold text-soft">{d}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: count }, (_, i) => {
              const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
              const open = iso > today && isWeekday(iso);
              return (
                <button
                  key={iso} type="button" disabled={!open} aria-pressed={iso === day} aria-label={label(iso, { weekday: 'long', day: 'numeric', month: 'long' })}
                  data-testid={`button-day-${iso}`} onClick={() => { setDay(iso); setTime(null); }}
                  className={cn('h-11 rounded-lg transition-colors', iso === day ? 'bg-navy font-bold text-white' : open ? 'bg-cream font-semibold hover:bg-[#f6d9b3]' : 'text-[#7b8896]')}
                >{i + 1}</button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-3 font-semibold" aria-live="polite" data-testid="text-selected-day">{label(day, { weekday: 'short', day: 'numeric', month: 'short' })} · {zoneName}</p>
          <div className="grid grid-cols-3 gap-2.5 md:grid-cols-1">
            {slots.map((s) => (
              <button key={s} type="button" aria-pressed={s === time} data-testid={`button-slot-${s}`} onClick={() => setTime(s)} className={cn('h-11 rounded-[10px] border text-[14.5px] font-semibold transition-colors', s === time ? 'border-navy bg-navy text-white' : 'border-[#ccd5df] hover:border-navy')}>{s}</button>
            ))}
          </div>
          {!slots.length && <p className="text-sm text-body">No call times on this day in your zone. Please pick another day.</p>}
        </div>
      </div>
      <div className="mt-7 border-t border-line pt-6">
        <EnquiryForm
          type="consultation" testId="booking" fields={fields} extra={extra} button="navy"
          submitLabel={`Request ${label(day, { weekday: 'short', day: 'numeric', month: 'short' })}, ${time ?? ''} ${zoneName}`}
          blocked={time ? undefined : 'Choose a time'}
          context={topic ? `Topic: ${topic}` : undefined}
          success="This time is a request. We will confirm it by email within one business day."
          note="Your chosen time is a request until we confirm it by email."
        />
      </div>
    </section>
  );
}
