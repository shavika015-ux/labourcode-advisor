import { useState } from 'react';
import { useUser } from '@/lib/auth-context';
import { getListAdminRecordsQueryKey, useListAdminRecords } from '@workspace/api-client-react';
import { TimePage } from '../staff/time';
import { addDays, clockTime, iso, num, short, text, useSave, weekStart, type Rec, type StaffData } from '../staff/data';
import { Chip, Nothing, PanelHead, Pill, Title } from '../staff/ui';
import { Avatar, downloadCsv, roleLabels, useTeam } from './common';
import { presenceOf } from './dashboard';

const TABS = ['My week', 'Team', 'Reports', 'Leave'] as const;
const hours = (entries: Rec[]) => entries.reduce((s, e) => s + num(e.data.durationHours), 0);
const requestTitle = (r: Rec) => r.kind === 'leave_request' ? `${text(r.data.leaveType, 'Leave').replace(/^./, (c) => c.toUpperCase())} leave ${short(text(r.data.from, iso()))}${r.data.to && r.data.to !== r.data.from ? ` – ${short(text(r.data.to))}` : ''}` : `Attendance regularisation ${short(text(r.data.date, iso()))}`;

export function Time({ data }: { data: StaffData }) {
  const { user } = useUser();
  const { team, nameOf } = useTeam();
  const save = useSave();
  const [tab, setTab] = useState<(typeof TABS)[number]>('My week');
  const [open, setOpen] = useState('');
  const me = user?.id;
  const mine = <T extends Rec>(items: T[]) => items.filter((i) => i.assignedTo === me);
  const myTime = mine(data.time);
  const own: StaffData = {
    ...data, time: myTime, tasks: mine(data.tasks), attendance: mine(data.attendance), leave: mine(data.leave), corrections: mine(data.corrections),
    running: myTime.find((e) => e.status === 'checked_in' && e.data.timerStartedAt), today: mine(data.attendance).find((a) => a.data.date === iso()),
  };

  // One approval row per person and week of submitted hours, then each pending request.
  const sheets = new Map<string, Rec[]>();
  for (const e of data.time.filter((x) => x.status === 'submitted' && x.assignedTo !== me)) {
    const key = `${e.assignedTo}|${weekStart(text(e.data.date, iso()))}`;
    sheets.set(key, [...(sheets.get(key) ?? []), e]);
  }
  const requests = [...data.leave, ...data.corrections].filter((r) => r.status === 'pending' && r.assignedTo !== me);
  const approvals = [
    ...[...sheets].map(([key, entries]) => { const [who, start] = key.split('|'); return { key, entries, title: `${nameOf(who)} – timesheet ${short(start)} – ${short(addDays(start, 6))}`, detail: `${hours(entries).toFixed(1)} hours, ${hours(entries.filter((e) => e.data.billable === true)).toFixed(1)} billable`, no: 'rejected', noLabel: 'Return' }; }),
    ...requests.map((r) => ({ key: String(r.id), entries: [r], title: `${nameOf(r.assignedTo)} – ${requestTitle(r)}`, detail: text(r.data.reason, 'No reason given'), no: 'declined', noLabel: 'Decline' })),
  ];
  const decide = (entries: Rec[], status: string) => entries.forEach((e) => save.patch(e, { status }));

  const monday = weekStart();
  const thisWeek = (e: Rec) => text(e.data.date) >= monday && text(e.data.date) <= addDays(monday, 6);
  const month = iso().slice(0, 7);
  const monthTime = data.time.filter((e) => text(e.data.date).startsWith(month));
  const report = [...data.clients.map((c) => ({ name: c.title, entries: monthTime.filter((e) => e.clientId === c.id) })), { name: 'Internal', entries: monthTime.filter((e) => e.clientId === null) }]
    .filter((r) => hours(r.entries) > 0).sort((a, b) => hours(b.entries) - hours(a.entries));
  const max = Math.max(1, ...report.map((r) => hours(r.entries)));
  const allRequests = [...data.leave, ...data.corrections].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <div className="mb-3 flex flex-wrap justify-end gap-2">{TABS.map((t) => <Pill key={t} active={tab === t} onClick={() => setTab(t)}>{t}</Pill>)}</div>
      {tab === 'My week' && (
        <>
          <TimePage data={own} title="Attendance & time" requestsHref="/portal/staff/requests" />
          <section className="sw-panel mt-4 pb-2"><PanelHead title="Waiting for your approval"><Chip tone="amber">{approvals.length}</Chip></PanelHead>
            <ul className="divide-y divide-[#edf0f2]">{approvals.map((a) => (
              <li key={a.key} className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-3"><span className="text-[12.5px] font-bold text-navy">{a.title}</span><button type="button" className="sw-button" aria-expanded={open === a.key} onClick={() => setOpen(open === a.key ? '' : a.key)} data-testid={`button-review-${a.key}`}>Review</button></div>
                {open === a.key && <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-[#f3f5f7] p-3 text-[12px]"><span className="flex-1">{a.detail}</span><button type="button" className="sw-button" disabled={save.busy} onClick={() => decide(a.entries, a.no)}>{a.noLabel}</button><button type="button" className="sw-button sw-button-primary" disabled={save.busy} onClick={() => decide(a.entries, 'approved')}>Approve</button></div>}
              </li>
            ))}</ul>
            {!approvals.length && <Nothing>Everything is approved.</Nothing>}
          </section>
        </>
      )}
      {tab === 'Team' && (
        <><Title title="Team" sub="Today, and hours for this week" />
          <div className="sw-panel overflow-x-auto"><table className="owner-table w-full min-w-[640px]"><thead><tr>{['Person', 'Today', 'Checked in', 'Hours', 'Billable'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{team.map((m) => { const week = data.time.filter((e) => e.assignedTo === m.id && thisWeek(e)); const state = presenceOf(data, m.id); const today = data.attendance.find((a) => a.assignedTo === m.id && a.data.date === iso()); return <tr key={m.id}><td><span className="flex items-center gap-2"><Avatar name={m.name} /><span><b>{m.name}</b><span className="block text-[11px] text-[#6b7d8d]">{roleLabels[m.role]}</span></span></span></td><td><Chip tone={state.tone}>{state.label}</Chip></td><td>{clockTime(today?.data.checkInAt) || '—'}</td><td>{hours(week).toFixed(1)} h</td><td>{hours(week.filter((e) => e.data.billable === true)).toFixed(1)} h</td></tr>; })}</tbody></table></div></>
      )}
      {tab === 'Reports' && (
        <><Title title="Hours by client" sub={new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}><button type="button" className="sw-button" onClick={() => downloadCsv(`hours-${month}.csv`, [['Date', 'Person', 'Client', 'Work', 'Hours', 'Billable'], ...monthTime.map((e) => [text(e.data.date), nameOf(e.assignedTo), data.clients.find((c) => c.id === e.clientId)?.title ?? 'Internal', e.title, num(e.data.durationHours), e.data.billable ? 'Yes' : 'No'])])}>Export Excel</button></Title>
          <div className="sw-panel space-y-3 p-4">{report.map((r) => <div key={r.name}><div className="flex justify-between text-[12.5px]"><b>{r.name}</b><span>{hours(r.entries).toFixed(1)} h</span></div><div className="mt-1 h-2 rounded-full bg-[#eef1f5]"><div className="h-full rounded-full bg-navy" style={{ width: `${(hours(r.entries) / max) * 100}%` }} /></div></div>)}{!report.length && <Nothing>No hours recorded this month.</Nothing>}</div></>
      )}
      {tab === 'Leave' && (
        <><Title title="Leave & regularisation" sub="Requests from the whole team" />
          <div className="sw-panel"><ul className="divide-y divide-[#edf0f2]">{allRequests.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="text-[12.5px] font-bold text-navy">{nameOf(r.assignedTo)} – {requestTitle(r)}<span className="block text-[11px] font-normal text-[#6b7d8d]">{text(r.data.reason)}</span></span>
            {r.status === 'pending' && r.assignedTo !== me ? <span className="flex gap-2"><button type="button" className="sw-button" onClick={() => decide([r], 'declined')}>Decline</button><button type="button" className="sw-button sw-button-primary" onClick={() => decide([r], 'approved')}>Approve</button></span> : <Chip tone={r.status === 'approved' ? 'green' : r.status === 'declined' ? 'red' : 'amber'}>{r.status}</Chip>}</li>)}</ul>{!allRequests.length && <Nothing>No requests yet.</Nothing>}</div></>
      )}
    </>
  );
}

/** Content editors may only read their own time records, so this loads nothing else. */
export function OwnTime() {
  const { user } = useUser();
  const useOwn = (kind: 'time_entry' | 'attendance' | 'leave_request' | 'attendance_correction') =>
    (useListAdminRecords({ kind }, { query: { queryKey: getListAdminRecordsQueryKey({ kind }) } }).data ?? []).filter((r) => r.assignedTo === user?.id);
  const time = useOwn('time_entry');
  const attendance = useOwn('attendance');
  const data: StaffData = {
    loading: false, error: false, retry: () => undefined, tasks: [], tickets: [], clients: [], time, attendance, leave: useOwn('leave_request'), corrections: useOwn('attendance_correction'),
    running: time.find((e) => e.status === 'checked_in' && e.data.timerStartedAt), today: attendance.find((a) => a.data.date === iso()),
  };
  return <TimePage data={data} requestsHref="/portal/admin/time" />;
}
