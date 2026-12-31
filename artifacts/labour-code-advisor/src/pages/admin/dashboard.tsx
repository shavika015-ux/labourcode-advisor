import { useUser } from '@/lib/auth-context';
import { Link } from 'wouter';
import { useListAdminLeads } from '@workspace/api-client-react';
import { addDays, code, due, iso, isHigh, list, num, overdue, short, taskOpen, text, ticketOpen, weekStart, type StaffData } from '../staff/data';
import { Chip, PanelHead } from '../staff/ui';
import { Avatar, useTeam } from './common';

export const sourceName: Record<string, string> = { contact: 'Contact form', consultation: 'Consultation bookings', callback: 'Call-back requests', proposal: 'Proposal requests', enquiry: 'Service enquiries', newsletter: 'Newsletter', 'eor-quote': 'EOR quote form' };
export const source = (type: string) => sourceName[type] ?? type.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const ticketStatus: Record<string, string> = { open: 'Open', in_progress: 'In progress', waiting_on_client: 'Waiting on client', resolved: 'Resolved', closed: 'Closed' };
export function presenceOf(data: StaffData, id: string) {
  const onLeave = data.leave.some((l) => l.assignedTo === id && l.status === 'approved' && text(l.data.from) <= iso() && text(l.data.to) >= iso());
  if (onLeave) return { label: 'On leave', tone: 'amber' as const };
  const today = data.attendance.find((a) => a.assignedTo === id && a.data.date === iso());
  if (!today || today.status !== 'checked_in' || today.data.presence === 'offline') return { label: 'Offline', tone: 'grey' as const };
  return today.data.presence === 'busy' ? { label: 'Busy', tone: 'amber' as const } : { label: 'Online', tone: 'green' as const };
}

export function Dashboard({ data }: { data: StaffData }) {
  const { user } = useUser();
  const { team, nameOf } = useTeam();
  const leads = useListAdminLeads().data ?? [];
  const clientName = (id: number | null) => data.clients.find((c) => c.id === id)?.title ?? '—';
  const open = data.tickets.filter(ticketOpen);
  const monday = weekStart();
  const weekEnd = addDays(monday, 6);
  const dueWeek = data.tasks.filter((t) => taskOpen(t) && due(t) && due(t) <= weekEnd).sort((a, b) => due(a).localeCompare(due(b)));
  const late = data.tasks.filter(overdue).length;
  const hours = data.time.filter((e) => text(e.data.date) >= monday && text(e.data.date) <= weekEnd);
  const total = hours.reduce((s, e) => s + num(e.data.durationHours), 0);
  const billable = hours.filter((e) => e.data.billable === true).reduce((s, e) => s + num(e.data.durationHours), 0);
  const states = team.map((m) => ({ ...m, state: presenceOf(data, m.id) }));
  const present = states.filter((m) => ['Online', 'Busy'].includes(m.state.label)).length;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const month = iso().slice(0, 7);
  const sources = [...leads.filter((l) => iso(new Date(l.createdAt)).startsWith(month)).reduce((map, l) => map.set(source(l.type), (map.get(source(l.type)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...sources.map(([, n]) => n));
  const kpis: [string, string | number, string, string][] = [
    ['New leads', leads.filter((l) => l.leadStage === 'new').length, `${leads.filter((l) => Date.parse(l.createdAt) > weekAgo).length} added in 7 days`, '/portal/admin/leads'],
    ['Open tickets', open.length, `${open.filter(isHigh).length} high priority`, '/portal/admin/tickets'],
    ['Tasks due / overdue', `${dueWeek.length - late} / ${late}`, 'due by Sunday', '/portal/admin/tasks'],
    ['Staff present', `${present} / ${team.length}`, `${states.filter((m) => m.state.label === 'On leave').length} on leave`, '/portal/admin/time'],
    ['Hours this week', `${Math.round(total)} h`, `${total ? Math.round((billable / total) * 100) : 0}% billable`, '/portal/admin/time'],
  ];
  const hour = new Date().getHours();

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-[24px] font-bold text-navy">Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {user?.firstName || 'there'}</h1><p className="text-[12.5px] text-[#6b7d8d]">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        <div className="flex gap-2"><Link href="/portal/admin/leads?new=1" className="sw-button">+ New lead</Link><Link href="/portal/admin/tasks?new=1" className="sw-button sw-button-primary">+ New task</Link></div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map(([name, value, hint, href]) => <Link key={name} href={href} className="sw-panel lift p-4"><p className="text-[11.5px] font-bold text-[#96560b]">{name}</p><p className="mt-2 font-display text-[28px] font-bold leading-none text-navy">{value}</p><p className="mt-2 text-[11px] text-[#6b7d8d]">{hint}</p></Link>)}
      </div>
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.7fr_1fr]">
        <section className="sw-panel min-w-0">
          <PanelHead title="Open tickets"><Link href="/portal/admin/tickets" className="text-[12px] font-bold text-rust underline">View all</Link></PanelHead>
          <div className="overflow-x-auto"><table className="owner-table w-full min-w-[520px]"><thead><tr>{['Ticket', 'Client', 'Category', 'Status', 'Owner'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{open.slice(0, 6).map((t) => <tr key={t.id}><td><Link href={`/portal/admin/tickets?id=${t.id}`} className="font-bold underline-offset-2 hover:underline">{code(t)}</Link></td><td>{clientName(t.clientId)}</td><td>{text(t.data.category, 'Other')}</td><td><Chip tone={t.status === 'open' ? 'red' : t.status === 'waiting_on_client' ? 'grey' : 'amber'}>{ticketStatus[t.status] ?? t.status}</Chip></td><td>{nameOf(t.assignedTo)}</td></tr>)}</tbody></table></div>
        </section>
        <section className="sw-panel pb-4">
          <PanelHead title="Leads by source · this month" />
          <div className="space-y-2.5 px-4">{sources.map(([name, n]) => <div key={name}><div className="flex justify-between text-[12px]"><span>{name}</span><b>{n}</b></div><div className="mt-1 h-1.5 rounded-full bg-[#eef1f5]"><div className="h-full rounded-full bg-navy" style={{ width: `${(n / max) * 100}%` }} /></div></div>)}{!sources.length && <p className="text-[12px] text-[#6b7d8d]">No enquiries yet this month.</p>}</div>
        </section>
        <section className="sw-panel">
          <PanelHead title="Tasks due this week"><Link href="/portal/admin/tasks" className="text-[12px] font-bold text-rust underline">Board</Link></PanelHead>
          <ul className="divide-y divide-[#edf0f2]">{dueWeek.slice(0, 6).map((t) => <li key={t.id} className="flex items-center gap-3 px-4 py-2.5"><span className="min-w-0 flex-1 text-[12.5px] font-bold text-navy">{t.title}<span className="block text-[11px] font-normal text-[#6b7d8d]">{clientName(t.clientId)}{list(t.data.clients).length ? ' and others' : ''}</span></span><Chip tone={overdue(t) ? 'red' : due(t) === iso() ? 'amber' : 'grey'}>{overdue(t) ? 'Overdue' : due(t) === iso() ? 'Today' : short(due(t))}</Chip><Avatar name={nameOf(t.assignedTo)} /></li>)}</ul>
        </section>
        <section className="sw-panel">
          <PanelHead title="Team status"><span className="text-[11.5px] text-[#6b7d8d]">{present} online · {team.length - present} away</span></PanelHead>
          <ul className="divide-y divide-[#edf0f2]">{states.map((m) => <li key={m.id} className="flex items-center gap-3 px-4 py-2.5"><Avatar name={m.name} /><span className="flex-1 text-[12.5px] font-bold text-navy">{m.name}</span><Chip tone={m.state.tone}>{m.state.label}</Chip></li>)}</ul>
        </section>
      </div>
    </>
  );
}
