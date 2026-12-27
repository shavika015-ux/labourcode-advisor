import { useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { cn } from '@/lib/utils';
import {
  ALLOWANCE, HOLIDAYS, addDays, clockTime, day, hms, iso, leaveBalance, num, short, text, useElapsed, usePresence, useSave, useTimer, weekStart, weekday,
  type Rec, type StaffData,
} from './data';
import { Chip, PanelHead, Title, type Tone } from './ui';

const statusTone: Record<string, Tone> = { approved: 'green', declined: 'red', rejected: 'red', pending: 'amber', submitted: 'amber', draft: 'grey', cancelled: 'grey' };
const sheetStatus = (entries: Rec[]) => entries.some((e) => e.status === 'rejected') ? 'rejected'
  : entries.some((e) => ['draft', 'checked_in'].includes(e.status)) ? 'draft'
    : entries.every((e) => e.status === 'approved') ? 'approved' : 'submitted';
const hoursOf = (entries: Rec[]) => entries.reduce((sum, entry) => sum + num(entry.data.durationHours), 0);
const cell = (value: number) => (value ? value.toFixed(1) : '–');
const range = (monday: string) => `${monday.slice(5, 7) === addDays(monday, 6).slice(5, 7) ? day(monday).getDate() : short(monday)} – ${short(addDays(monday, 6))}`;

export function TimePage({ data, requestsHref = '/portal/staff/requests', title = 'My attendance & time' }: { data: StaffData; requestsHref?: string; title?: string }) {
  const presence = usePresence(data);
  const timer = useTimer(data);
  const save = useSave();
  const seconds = useElapsed(data.running);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ clientId: '', label: '', date: iso(), hours: '' });

  const monday = weekStart();
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const week = data.time.filter((entry) => text(entry.data.date) >= monday && text(entry.data.date) <= dates[6]);
  const rows = new Map<string, Rec[]>();
  for (const entry of week) {
    const key = `${entry.clientId}|${text(entry.data.label, entry.title)}`;
    rows.set(key, [...(rows.get(key) ?? []), entry]);
  }
  const clientName = (id: number | null) => data.clients.find((client) => client.id === id)?.title ?? 'Internal';
  const sendable = week.filter((entry) => ['draft', 'rejected'].includes(entry.status));
  const status = sheetStatus(week);

  const month = iso().slice(0, 7);
  const present = data.attendance.filter((record) => text(record.data.date).startsWith(month) && record.data.checkInAt);
  const onLeave = data.leave.filter((item) => item.status === 'approved' && text(item.data.from).startsWith(month)).reduce((sum, item) => sum + num(item.data.days), 0);
  const asked = new Set(data.corrections.filter((item) => item.status !== 'cancelled').map((item) => text(item.data.date)));
  const missing = present.filter((record) => !record.data.checkOutAt && text(record.data.date) < iso() && !asked.has(text(record.data.date)));

  const past = [1, 2, 3].map((n) => addDays(monday, -7 * n)).map((start) => ({
    start, entries: data.time.filter((entry) => text(entry.data.date) >= start && text(entry.data.date) <= addDays(start, 6)),
  })).filter((item) => item.entries.length);

  const add = (event: FormEvent) => {
    event.preventDefault();
    save.add({
      kind: 'time_entry', title: form.label.trim(), status: 'draft', clientId: form.clientId ? Number(form.clientId) : null,
      data: { label: form.label.trim(), date: form.date, durationHours: Number(form.hours), billable: form.clientId !== '' },
    }, () => { setForm({ ...form, label: '', hours: '' }); setAdding(false); });
  };

  return (
    <>
      <Title title={title} sub="Only your own hours. Your manager approves them."><Link href={requestsHref} className="sw-button">Apply for leave</Link></Title>
      <div className="grid gap-3 lg:grid-cols-[1fr_1.6fr]">
        <section className="rounded-xl bg-navy p-4 text-white">
          <p className="text-[11.5px] text-ice">Today · {weekday(iso())} {short(iso())}</p>
          <p className="mt-1 font-display text-[26px] font-bold">{data.today?.status === 'checked_out' ? 'Checked out' : data.today ? 'Checked in' : 'Not checked in'}</p>
          <p className="text-[11.5px] text-ice">{data.today?.status === 'checked_out' ? `${clockTime(data.today.data.checkInAt)} – ${clockTime(data.today.data.checkOutAt)}` : data.today ? `Since ${clockTime(data.today.data.checkInAt)} · Web` : 'Start your day by checking in'}</p>
          {data.today?.status !== 'checked_out' && <button type="button" className="sw-button mt-3 w-full" disabled={presence.busy} onClick={data.today ? presence.checkOut : () => presence.checkIn()}>{data.today ? 'Check out' : 'Check in'}</button>}
        </section>
        <section className="sw-panel flex flex-wrap items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <p className={cn('text-[11px] font-bold', data.running ? 'text-[#1f7a45]' : 'text-[#6b7d8d]')}>{data.running ? '● Timer running' : 'Timer stopped'}</p>
            <p className="text-[14px] font-bold text-navy">{data.running?.title ?? 'Start a task timer'}</p>
            <p className="text-[11.5px] text-[#6b7d8d]">{data.running ? `${clientName(data.running.clientId)} · ${data.running.data.billable ? 'Billable' : 'Internal'}` : 'Use ▶ on your dashboard, or choose a task here'}</p>
          </div>
          {data.running ? (
            <><span className="font-display text-[30px] font-bold tabular-nums text-navy">{hms(seconds)}</span><button type="button" className="sw-button !border-[#9b2c2c] !bg-[#9b2c2c] !text-white" disabled={timer.busy} onClick={timer.stop}>Stop</button></>
          ) : (
            <select aria-label="Start timer for task" className="sw-field !w-auto max-w-[260px]" value="" onChange={(e) => { const task = data.tasks.find((t) => String(t.id) === e.target.value); if (task) timer.start(task); }}>
              <option value="">Start timer…</option>{data.tasks.filter((t) => !['done', 'cancelled'].includes(t.status)).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          )}
        </section>
      </div>

      <section className="sw-panel mt-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <h2 className="flex items-center gap-2 text-[14px] font-bold text-navy">My timesheet · {range(monday)} {monday.slice(0, 4)} <Chip tone={statusTone[status]}>{status}</Chip></h2>
          <div className="flex gap-2">
            <button type="button" className="sw-button" onClick={() => setAdding(!adding)}>+ Add time</button>
            <button type="button" className="btn btn-orange btn-sm disabled:opacity-50" disabled={!sendable.length || save.busy} onClick={() => sendable.forEach((entry) => save.patch(entry, { status: 'submitted' }))}>Submit to my manager</button>
          </div>
        </div>
        {adding && (
          <form onSubmit={add} className="grid gap-2 border-t border-[#edf0f2] p-4 sm:grid-cols-[180px_1fr_150px_90px_auto]">
            <select aria-label="Client" className="sw-field" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">Internal</option>{data.clients.map((client) => <option key={client.id} value={client.id}>{client.title}</option>)}</select>
            <input required aria-label="Task" placeholder="Task" className="sw-field" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            <input required type="date" aria-label="Date" max={iso()} className="sw-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input required type="number" step="0.25" min="0.25" max="16" aria-label="Hours" placeholder="Hours" className="sw-field" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
            <button type="submit" className="sw-button sw-button-primary" disabled={save.busy}>Add</button>
          </form>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-center text-[12px] text-navy">
            <thead className="bg-[#f8f9fa] text-[11px] text-[#6b7d8d]"><tr><th className="px-4 py-2 text-left">Client · task</th>{dates.map((date) => <th key={date}>{weekday(date)}</th>)}<th>Total</th><th className="pr-4">Billable</th></tr></thead>
            <tbody>
              {[...rows].filter(([, entries]) => hoursOf(entries) > 0).map(([key, entries]) => (
                <tr key={key} className="border-t border-[#edf0f2]">
                  <td className="px-4 py-2 text-left"><b className="block">{clientName(entries[0].clientId)}</b><span className="text-[11px] text-[#6b7d8d]">{text(entries[0].data.label, entries[0].title)}</span></td>
                  {dates.map((date) => <td key={date}>{cell(hoursOf(entries.filter((e) => e.data.date === date)))}</td>)}
                  <td className="font-bold">{hoursOf(entries).toFixed(1)}</td>
                  <td className="pr-4"><Chip tone={entries[0].data.billable ? 'green' : 'grey'}>{entries[0].data.billable ? 'Yes' : 'No'}</Chip></td>
                </tr>
              ))}
              <tr className="border-t border-[#dfe5e9] bg-[#f8f9fa] font-bold">
                <td className="px-4 py-2.5 text-left">Total</td>{dates.map((date) => <td key={date}>{cell(hoursOf(week.filter((e) => e.data.date === date)))}</td>)}
                <td>{hoursOf(week).toFixed(1)}</td><td className="pr-4 text-[11px] font-semibold">{hoursOf(week.filter((e) => e.data.billable)).toFixed(1)} billable</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        <section className="sw-panel pb-4">
          <PanelHead title={`My ${new Date().toLocaleDateString('en-GB', { month: 'long' })} attendance`} />
          <div className="grid grid-cols-3 px-4">
            {[[present.length, 'Present'], [onLeave, 'Leave'], [missing.length, 'To regularise']].map(([value, label], i) => (
              <div key={label}><p className={cn('font-display text-[22px] font-bold', i === 2 && value ? 'text-[#96560b]' : 'text-navy')}>{value}</p><p className="text-[11px] text-[#6b7d8d]">{label}</p></div>
            ))}
          </div>
          {missing.map((record) => <Link key={record.id} href={`${requestsHref}?date=${text(record.data.date)}`} className="mt-3 block px-4 text-[12px] font-bold text-rust underline">Regularise {short(text(record.data.date))} →</Link>)}
        </section>
        <section className="sw-panel pb-2">
          <PanelHead title="My past timesheets" />
          {past.map(({ start, entries }) => (
            <div key={start} className="grid grid-cols-3 items-center border-t border-[#edf0f2] px-4 py-2.5 text-[12px] text-navy">
              <span>{range(start)}</span><span>{hoursOf(entries).toFixed(1)} h</span><span className="justify-self-end"><Chip tone={statusTone[sheetStatus(entries)]}>{sheetStatus(entries)}</Chip></span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export function RequestsPage({ data }: { data: StaffData }) {
  const requested = new URLSearchParams(useSearch()).get('date');
  const save = useSave();
  const [mode, setMode] = useState<'leave' | 'fix'>(requested ? 'fix' : 'leave');
  const [form, setForm] = useState({ leaveType: 'casual', from: addDays(iso(), 3), to: addDays(iso(), 4), date: requested ?? addDays(iso(), -1), requestedIn: '09:00', requestedOut: '18:00', reason: '' });
  const balance = leaveBalance(data.leave);
  const requests = [...data.leave, ...data.corrections].sort((a, b) => text(b.data.from, text(b.data.date)).localeCompare(text(a.data.from, text(a.data.date))));
  const days = Math.round((day(form.to).getTime() - day(form.from).getTime()) / 86400000) + 1;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const reason = form.reason.trim();
    const done = () => setForm({ ...form, reason: '' });
    if (mode === 'leave') save.add({ kind: 'leave_request', title: `${form.leaveType} leave · ${form.from}`, status: 'pending', data: { leaveType: form.leaveType, from: form.from, to: form.to, days, reason } }, done);
    else save.add({ kind: 'attendance_correction', title: `Attendance correction · ${form.date}`, status: 'pending', data: { date: form.date, requestedIn: form.requestedIn, requestedOut: form.requestedOut, reason } }, done);
  };
  const label = 'block text-[11px] font-bold text-navy';

  return (
    <>
      <Title title="Leave & regularisation" sub="Your own balance and requests" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl bg-navy p-4 text-white"><p className="text-[11.5px] text-ice">Total balance</p><p className="font-display text-[28px] font-bold">{balance.total} days</p><p className="text-[11px] text-ice">Across all types</p></div>
        {(Object.keys(ALLOWANCE) as (keyof typeof ALLOWANCE)[]).map((type) => <div key={type} className="sw-panel p-4"><p className="text-[11.5px] capitalize text-[#6b7d8d]">{type} leave</p><p className="font-display text-[28px] font-bold text-navy">{balance[type]}</p><p className="text-[11px] text-[#6b7d8d]">days left</p></div>)}
      </div>
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[1fr_1.1fr]">
        <form onSubmit={submit} className="sw-panel space-y-3 p-4">
          <div className="flex gap-1.5">
            {([['leave', 'Apply for leave'], ['fix', 'Regularise attendance']] as const).map(([value, name]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={cn('rounded-full border px-3.5 py-1.5 text-[11.5px] font-bold', mode === value ? 'border-navy bg-navy text-white' : 'border-[#d7dfe5] text-[#41576b]')}>{name}</button>)}
          </div>
          {mode === 'leave' ? (
            <>
              <label className={label}>Leave type<select className="sw-field mt-1" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>{Object.keys(ALLOWANCE).map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)} leave</option>)}</select></label>
              <div className="grid grid-cols-2 gap-2">
                <label className={label}>From<input type="date" required className="sw-field mt-1" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value, to: e.target.value > form.to ? e.target.value : form.to })} /></label>
                <label className={label}>To<input type="date" required min={form.from} className="sw-field mt-1" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></label>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <label className={label}>Date<input type="date" required max={iso()} className="sw-field mt-1" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
              <label className={label}>Check-in<input type="time" required className="sw-field mt-1" value={form.requestedIn} onChange={(e) => setForm({ ...form, requestedIn: e.target.value })} /></label>
              <label className={label}>Check-out<input type="time" required className="sw-field mt-1" value={form.requestedOut} onChange={(e) => setForm({ ...form, requestedOut: e.target.value })} /></label>
            </div>
          )}
          <label className={label}>Reason<textarea required maxLength={1000} className="sw-field mt-1 min-h-16" placeholder="Short reason for your manager" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} data-testid="input-request-reason" /></label>
          <button type="submit" className="btn btn-orange btn-sm" disabled={save.busy}>Send to my manager</button>
        </form>
        <section className="sw-panel pb-3">
          <PanelHead title="My requests" />
          {requests.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 border-t border-[#edf0f2] px-4 py-2.5">
              <div>
                <p className="text-[12.5px] font-bold text-navy">{item.kind === 'leave_request' ? `${text(item.data.leaveType).replace(/^./, (c) => c.toUpperCase())} leave` : 'Attendance correction'}</p>
                <p className="text-[11px] text-[#6b7d8d]">{short(text(item.data.from, text(item.data.date)))} {text(item.data.from, text(item.data.date)).slice(0, 4)}{item.kind === 'leave_request' ? ` · ${num(item.data.days)} ${num(item.data.days) === 1 ? 'day' : 'days'}` : ''}</p>
              </div>
              <span className="flex items-center gap-2">
                <Chip tone={statusTone[item.status]}>{item.status}</Chip>
                {item.status === 'pending' && <button type="button" className="text-[11px] font-bold text-rust underline" onClick={() => window.confirm('Cancel this pending request?') && save.patch(item, { status: 'cancelled' })}>Cancel</button>}
              </span>
            </div>
          ))}
          <div className="border-t border-[#edf0f2] px-4 pt-4">
            <h3 className="text-[13px] font-bold text-navy">National holidays 2027</h3>
            {HOLIDAYS.map(([date, name]) => <p key={date} className="mt-2 flex gap-4 text-[12px] text-navy"><b className="w-14 text-rust">{short(date)}</b>{name}</p>)}
          </div>
        </section>
      </div>
    </>
  );
}
