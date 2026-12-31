import { useState, type FormEvent } from 'react';
import { useSearch } from 'wouter';
import { cn } from '@/lib/utils';
import { day, due, iso, overdue, short, taskOpen, text, useSave, type Rec, type StaffData } from '../staff/data';
import { Chip, Nothing, Pill, Title } from '../staff/ui';
import { Avatar, Modal, label, useTeam } from './common';

const COLUMNS = [['todo', 'To do', 'in_progress', 'Start'], ['in_progress', 'In progress', 'done', 'Mark done'], ['done', 'Done', 'todo', 'Reopen']];
const VIEWS = ['List', 'Board', 'Calendar', 'Recurring'] as const;
const nextMonth = (date: string) => {
  const d = day(date);
  const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return iso(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), last)));
};

export function Tasks({ data }: { data: StaffData }) {
  const save = useSave();
  const { team, nameOf } = useTeam();
  const query = new URLSearchParams(useSearch());
  const searchTerm = (query.get('search') ?? '').toLocaleLowerCase();
  const [view, setView] = useState<(typeof VIEWS)[number]>('Board');
  const [staff, setStaff] = useState('');
  const [clientId, setClientId] = useState('');
  const [monthOnly, setMonthOnly] = useState(false);
  const [adding, setAdding] = useState(query.has('new'));
  const empty = { title: '', clientId: query.get('client') ?? '', assignedTo: '', dueAt: iso(), category: 'PF', recurring: '' };
  const [form, setForm] = useState(empty);
  const month = iso().slice(0, 7);
  const tasks = data.tasks.filter((t) => t.status !== 'cancelled' && (!searchTerm || t.title.toLocaleLowerCase().includes(searchTerm)) && (!staff || t.assignedTo === staff) && (!clientId || String(t.clientId) === clientId) && (!monthOnly || due(t).startsWith(month)))
    .sort((a, b) => due(a).localeCompare(due(b)));
  const clientName = (id: number | null) => data.clients.find((c) => c.id === id)?.title ?? 'Internal';
  const tone = (t: Rec) => !taskOpen(t) ? 'green' as const : overdue(t) ? 'red' as const : due(t) === iso() ? 'amber' as const : 'grey' as const;
  const when = (t: Rec) => !taskOpen(t) ? 'Done' : !due(t) ? 'No date' : overdue(t) ? `Overdue · ${short(due(t))}` : `Due ${short(due(t))}`;
  const move = (t: Rec, status: string) => save.patch(t, { status, data: status === 'done' ? { completedAt: iso() } : {} });

  const add = (event: FormEvent) => {
    event.preventDefault();
    save.add({ kind: 'task', title: form.title.trim(), status: 'todo', clientId: form.clientId ? Number(form.clientId) : null, assignedTo: form.assignedTo || null, data: { dueAt: form.dueAt, category: form.category, ...(form.recurring ? { recurring: form.recurring } : {}) } }, () => { setAdding(false); setForm(empty); });
  };
  const offset = (day(`${month}-01`).getDay() + 6) % 7;
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  const recurring = tasks.filter((t) => t.data.recurring);
  const exists = (t: Rec) => data.tasks.some((x) => x.id !== t.id && x.clientId === t.clientId && text(x.data.category) === text(t.data.category) && x.data.recurring && due(x) === nextMonth(due(t) || iso()));

  return (
    <>
      <Title title="Tasks" sub={`${tasks.filter(taskOpen).length} open · ${tasks.filter(overdue).length} overdue`}>
        {VIEWS.map((v) => <Pill key={v} active={view === v} onClick={() => setView(v)}>{v === 'Recurring' ? 'Recurring templates' : v}</Pill>)}
        <button type="button" className="sw-button sw-button-primary" onClick={() => setAdding(true)} data-testid="button-add-task">+ New task</button>
      </Title>
      <div className="mb-4 flex flex-wrap gap-2">
        <select aria-label="Staff" className="sw-field !w-auto" value={staff} onChange={(e) => setStaff(e.target.value)}><option value="">All staff</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <select aria-label="Client" className="sw-field !w-auto" value={clientId} onChange={(e) => setClientId(e.target.value)}><option value="">All clients</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        <Pill active={monthOnly} onClick={() => setMonthOnly(!monthOnly)}>Due this month</Pill>
      </div>
      {view === 'Board' && (
        <div className="grid items-start gap-3 md:grid-cols-3">{COLUMNS.map(([status, name, next, action]) => {
          const items = tasks.filter((t) => t.status === status);
          return (
            <section key={status} className="rounded-xl bg-[#e9edf1] p-2.5">
              <h2 className="flex justify-between px-1 pb-2 text-[13px] font-bold text-navy">{name}<span>{items.length}</span></h2>
              <div className="space-y-2">{items.map((t) => (
                <article key={t.id} className="rounded-xl bg-white p-3" data-testid={`card-task-${t.id}`}>
                  <div className="flex gap-1.5">{text(t.data.category) && <Chip>{text(t.data.category)}</Chip>}{t.data.recurring ? <Chip tone="amber">{text(t.data.recurring)}</Chip> : null}</div>
                  <p className="mt-2 text-[12.5px] font-bold text-navy">{t.title}</p><p className="text-[11px] text-[#6b7d8d]">{clientName(t.clientId)}</p>
                  <div className="mt-3 flex items-center justify-between gap-2"><Chip tone={tone(t)}>{when(t)}</Chip><span className="flex items-center gap-2"><button type="button" className="sw-button !min-h-7" disabled={save.busy} onClick={() => move(t, next)}>{action}</button><Avatar name={nameOf(t.assignedTo)} /></span></div>
                </article>
              ))}</div>
              {!items.length && <Nothing>No tasks here.</Nothing>}
            </section>
          );
        })}</div>
      )}
      {view === 'List' && (
        <div className="sw-panel overflow-x-auto"><table className="owner-table w-full min-w-[680px]"><thead><tr>{['Task', 'Client', 'Assignee', 'Due', 'Status'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{tasks.map((t) => <tr key={t.id}><td className="font-bold">{t.title}</td><td>{clientName(t.clientId)}</td>
            <td><select aria-label={`Assignee for ${t.title}`} className="sw-field" value={t.assignedTo ?? ''} onChange={(e) => save.patch(t, { assignedTo: e.target.value || null })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></td>
            <td><Chip tone={tone(t)}>{when(t)}</Chip></td>
            <td><select aria-label={`Status for ${t.title}`} className="sw-field" value={t.status} onChange={(e) => move(t, e.target.value)}>{COLUMNS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></td></tr>)}</tbody></table></div>
      )}
      {view === 'Calendar' && (
        <div className="sw-panel overflow-x-auto p-3"><h2 className="mb-2 text-[14px] font-bold text-navy">{day(`${month}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
          <div className="grid min-w-[700px] grid-cols-7 gap-1 text-[11px]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <b key={d} className="px-1 text-[#6b7d8d]">{d}</b>)}
            {Array.from({ length: offset }, (_, i) => <span key={`e${i}`} />)}
            {Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).map((date, i) => <div key={date} className={cn('min-h-20 rounded-lg border p-1', date === iso() ? 'border-orange bg-[#fdf6ea]' : 'border-[#edf0f2]')}><b>{i + 1}</b>{tasks.filter((t) => due(t) === date).map((t) => <p key={t.id} title={`${t.title} · ${clientName(t.clientId)}`} className={cn('mt-1 truncate rounded px-1', taskOpen(t) ? 'bg-[#e6ecf2]' : 'bg-[#e3f4ea]')}>{t.title}</p>)}</div>)}
          </div>
        </div>
      )}
      {view === 'Recurring' && (
        <div className="sw-panel"><ul className="divide-y divide-[#edf0f2]">{recurring.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="text-[12.5px] font-bold text-navy">{t.title}<span className="block text-[11px] font-normal text-[#6b7d8d]">{clientName(t.clientId)} · {text(t.data.recurring)} · {nameOf(t.assignedTo)} · {when(t)}</span></span>
          {exists(t) ? <Chip tone="green">Next one created</Chip> : <button type="button" className="sw-button" disabled={save.busy} onClick={() => save.add({ kind: 'task', title: t.title, status: 'todo', clientId: t.clientId, assignedTo: t.assignedTo, data: { category: t.data.category, recurring: t.data.recurring, dueAt: nextMonth(due(t) || iso()) } })}>Create next month’s task</button>}</li>)}</ul>{!recurring.length && <Nothing>No recurring tasks.</Nothing>}</div>
      )}
      {adding && (
        <Modal title="New task" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
            <label className={cn(label, 'sm:col-span-2')}>Task<input required className="sw-field mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="input-task-title" /></label>
            <label className={label}>Client<select className="sw-field mt-1" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">Internal</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
            <label className={label}>Assignee<select className="sw-field mt-1" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label className={label}>Due date<input type="date" required className="sw-field mt-1" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} /></label>
            <label className={label}>Category<select className="sw-field mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['PF', 'ESI', 'PT', 'LWF', 'Notice', 'Audit', 'EOR', 'Labour Code', 'Other'].map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className={label}>Repeats<select className="sw-field mt-1" value={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.value })}><option value="">No</option><option>Monthly</option></select></label>
            <button type="submit" className="sw-button sw-button-primary self-end" disabled={save.busy}>Create task</button>
          </form>
        </Modal>
      )}
    </>
  );
}
