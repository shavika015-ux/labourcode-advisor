import { useUser } from '@/lib/auth-context';
import { Play } from 'lucide-react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import {
  HOLIDAYS, addDays, age, clockTime, code, due, hms, iso, leaveBalance, list, num, overdue, short, taskOpen, text, ticketOpen, needsMe, priority,
  useElapsed, presenceStyles, usePresence, useSave, useTimer, weekStart, weekday, type Activity, type Rec, type StaffData,
} from './data';
import { clientStatus } from './clients';
import { Chip, PanelHead, muted, type Tone } from './ui';

export const dueChip = (task: Rec): [string, Tone] =>
  overdue(task) ? ['Overdue', 'red'] : due(task) === iso() ? ['Today', 'amber'] : !due(task) ? ['No date', 'grey']
    : [due(task) <= addDays(iso(), 6) ? weekday(due(task)) : short(due(task)), 'grey'];
export const priorityTone = (ticket: Rec): Tone => (['high', 'urgent'].includes(priority(ticket)) ? 'red' : priority(ticket) === 'low' ? 'grey' : 'amber');

export function ticketState(ticket: Rec) {
  if (ticket.status === 'waiting_on_client') return 'Waiting on client';
  if (!ticketOpen(ticket)) return 'Resolved';
  const last = list<Activity>(ticket.data.activity).at(-1);
  if (last?.type === 'reply' && !last.staff) return `Client replied ${age(last.createdAt ?? ticket.updatedAt)} ago`;
  return 'Waiting on you';
}

export function Dashboard({ data }: { data: StaffData }) {
  const { user } = useUser();
  const presence = usePresence(data);
  const timer = useTimer(data);
  const save = useSave();
  const seconds = useElapsed(data.running);

  const open = data.tasks.filter(taskOpen).sort((a, b) => due(a).localeCompare(due(b)));
  const tickets = data.tickets.filter(ticketOpen).sort((a, b) => Number(needsMe(b)) - Number(needsMe(a)) || b.id - a.id);
  const week = data.time.filter((entry) => text(entry.data.date) >= weekStart());
  const hours = week.reduce((sum, entry) => sum + num(entry.data.durationHours), 0);
  const billable = week.filter((entry) => entry.data.billable).reduce((sum, entry) => sum + num(entry.data.durationHours), 0);
  const holiday = HOLIDAYS.find(([date]) => date >= iso());
  const clientName = (id: number | null) => data.clients.find((client) => client.id === id)?.title ?? 'Internal';
  const late = data.tasks.filter(overdue).length;
  const high = tickets.filter((ticket) => priorityTone(ticket) === 'red').length;
  const hour = new Date().getHours();

  const stats: [string, string | number, string, string, string][] = [
    ['Tasks due today', open.filter((task) => due(task) === iso()).length, late ? `+ ${late} overdue` : 'Nothing overdue', late ? 'text-[#a11d1d]' : 'text-[#1f7a45]', '/portal/staff/tasks'],
    ['My open tickets', tickets.length, `${high} high priority`, 'text-[#96560b]', '/portal/staff/tickets'],
    ['Hours this week', `${hours.toFixed(1)} h`, `${hours ? Math.round((billable / hours) * 100) : 0}% billable`, 'text-[#1f7a45]', '/portal/staff/time'],
    ['Leave balance', `${leaveBalance(data.leave).total} days`, holiday ? `Next holiday ${short(holiday[0])}` : '', 'text-[#6b7d8d]', '/portal/staff/requests'],
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold text-navy">Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {user?.firstName || 'there'}</h1>
          <p className="mt-0.5 text-[12.5px] text-[#6b7d8d]">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · {data.clients.length} clients assigned to you</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data.today?.data.checkInAt ? <span className={muted}>Checked in {clockTime(data.today.data.checkInAt)}</span> : null}
          <div className="flex gap-1 rounded-lg border border-[#d7dfe5] bg-white p-1" role="group" aria-label="Your status">
            {(['online', 'busy', 'offline'] as const).map((value) => (
              <button key={value} type="button" aria-pressed={presence.status === value} disabled={presence.busy || data.today?.status === 'checked_out'} onClick={() => presence.set(value)} className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-bold', presence.status === value ? 'bg-navy text-white' : 'text-[#6b7d8d]')}>
                <i className={cn('size-1.5 rounded-full', presenceStyles[value].dot)} />{presenceStyles[value].label}
              </button>
            ))}
          </div>
          <Link href="/portal/staff/time" className="sw-button sw-button-primary">Open timesheet</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, hint, tone, href]) => (
          <Link key={label} href={href} className="sw-panel lift p-4">
            <p className="text-[11.5px] font-semibold text-rust">{label}</p>
            <p className="mt-1 font-display text-[28px] font-bold leading-tight text-navy">{value}</p>
            <p className={cn('mt-1 text-[11px] font-semibold', tone)}>{hint}</p>
          </Link>
        ))}
      </div>

      {data.running && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-navy px-5 py-3.5 text-white">
          <span className="text-[11px] font-bold text-[#7fdba2]">● Timer running</span>
          <span className="min-w-[60%] flex-1 text-[13px] font-bold sm:min-w-0">{data.running.title} · {clientName(data.running.clientId)}</span>
          <span className="font-display text-[24px] font-bold tabular-nums">{hms(seconds)}</span>
          <button type="button" className="sw-button" disabled={timer.busy} onClick={timer.stop}>Stop</button>
        </div>
      )}

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[1.4fr_1fr]">
        <section className="sw-panel pb-2">
          <PanelHead title="My tasks today"><Link href="/portal/staff/tasks" className="text-[11px] font-bold text-rust underline">All tasks</Link></PanelHead>
          {open.slice(0, 5).map((task) => {
            const [label, tone] = dueChip(task);
            return (
              <div key={task.id} className="flex items-center gap-3 border-t border-[#edf0f2] px-4 py-2.5">
                <input type="checkbox" aria-label={`Mark ${task.title} done`} disabled={save.busy} checked={false} onChange={() => save.patch(task, { status: 'done', data: { completedAt: iso() } })} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-navy">{task.title}</p>
                  <p className="truncate text-[11px] text-[#6b7d8d]">{clientName(task.clientId)}{task.data.recurring ? ' · recurring' : ''}</p>
                </div>
                <Chip tone={tone}>{label}</Chip>
                <button type="button" aria-label={`Start timer for ${task.title}`} className="sw-button !min-h-8 !px-2.5" disabled={timer.busy} onClick={() => timer.start(task)}><Play size={11} fill="currentColor" /></button>
              </div>
            );
          })}
        </section>
        <section className="sw-panel pb-3">
          <PanelHead title="My open tickets"><Link href="/portal/staff/tickets" className="text-[11px] font-bold text-rust underline">Inbox</Link></PanelHead>
          <div className="space-y-2 px-3">
            {tickets.slice(0, 3).map((ticket) => (
              <Link key={ticket.id} href={`/portal/staff/tickets?id=${ticket.id}`} className="block rounded-lg border border-[#e7ebed] p-3 transition-colors hover:bg-[#fbf4e9]">
                <span className="flex justify-between gap-2 text-[11px] text-[#6b7d8d]"><span>{code(ticket)} · {clientName(ticket.clientId)}</span><b className={cn('capitalize', priorityTone(ticket) === 'red' ? 'text-[#a11d1d]' : priorityTone(ticket) === 'amber' ? 'text-[#96560b]' : '')}>{priority(ticket)}</b></span>
                <span className="mt-1 block text-[12.5px] font-bold text-navy">{ticket.title}</span>
                <span className="mt-0.5 block text-[11px] text-[#6b7d8d]">{ticketState(ticket)}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="sw-panel mt-3 pb-4">
        <PanelHead title="My clients"><span className="text-[11px] text-[#6b7d8d]">You can only see clients assigned to you</span></PanelHead>
        <div className="grid gap-2 px-4 sm:grid-cols-3 xl:grid-cols-5">
          {data.clients.map((client) => {
            const [label, tone] = clientStatus(data, client);
            return (
              <Link key={client.id} href={`/portal/staff/clients?id=${client.id}`} className="rounded-lg bg-[#f5f7f9] px-3 py-2.5 transition-colors hover:bg-[#fbf4e9]">
                <span className="block truncate text-[12.5px] font-bold text-navy">{client.title}</span>
                <span className={cn('block text-[11px] font-semibold', tone)}>{label}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
