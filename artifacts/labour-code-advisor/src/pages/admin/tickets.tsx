import { useEffect, useState, type FormEvent } from 'react';
import { useUser } from '@/lib/auth-context';
import { useSearch } from 'wouter';
import { cn } from '@/lib/utils';
import { age, code, isHigh, iso, lastActivity, list, priority, stamp, text, ticketOpen, useSave, type Activity, type Rec, type StaffData } from '../staff/data';
import { Chip, Nothing, Pill } from '../staff/ui';
import { Modal, label, useTeam } from './common';
import { ticketStatus } from './dashboard';

const EMPTY = { title: '', clientId: '', category: 'EPF', priority: 'medium', message: '' };

export function Tickets({ data }: { data: StaffData }) {
  const { user } = useUser();
  const { team } = useTeam();
  const save = useSave();
  const locationSearch = useSearch();
  const [filter, setFilter] = useState(0);
  const [selected, setSelected] = useState(Number(new URLSearchParams(locationSearch).get('id')) || 0);
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  const [body, setBody] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  useEffect(() => {
    setSelected(Number(new URLSearchParams(locationSearch).get('id')) || 0);
  }, [locationSearch]);
  const filters: [string, (t: Rec) => boolean][] = [
    ['Open', ticketOpen], ['Mine', (t) => ticketOpen(t) && t.assignedTo === user?.id],
    ['Waiting', (t) => t.status === 'waiting_on_client'], ['Resolved', (t) => !ticketOpen(t)],
  ];
  const shown = data.tickets.filter(filters[filter][1]).sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
  const ticket = data.tickets.find((t) => t.id === selected) ?? shown[0];
  const clientName = (id: number | null) => data.clients.find((c) => c.id === id)?.title ?? 'No client';
  const files = list<{ objectPath: string; name: string }>(ticket?.data.attachments);
  const linked = ticket && data.tasks.find((t) => t.data.ticketId === ticket.id);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const entry: Activity = { type: mode, body: body.trim(), author: user?.fullName || 'Team', authorId: user?.id, staff: true, createdAt: new Date().toISOString() };
    save.patch(ticket!, { data: { activity: [...list<Activity>(ticket!.data.activity), entry] }, ...(mode === 'reply' ? { status: 'waiting_on_client' } : {}) }, () => setBody(''));
  };
  const create = (event: FormEvent) => {
    event.preventDefault();
    const { title, clientId, ...rest } = form;
    save.add({ kind: 'ticket', title: title.trim(), status: 'open', clientId: Number(clientId), data: { ...rest, activity: [] } }, () => { setAdding(false); setForm(EMPTY); setFilter(0); });
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <section className="sw-panel">
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between"><h1 className="text-[20px] font-bold text-navy">Tickets</h1><button type="button" className="sw-button" onClick={() => setAdding(true)} data-testid="button-create-ticket">+ New</button></div>
          <div className="flex flex-wrap gap-1.5">{filters.map(([name, test], i) => <Pill key={name} active={filter === i} onClick={() => { setFilter(i); setSelected(0); }}>{name} ({data.tickets.filter(test).length})</Pill>)}</div>
        </div>
        <ul>{shown.map((t) => (
          <li key={t.id}><button type="button" onClick={() => setSelected(t.id)} className={cn('w-full border-l-[3px] border-t border-t-[#edf0f2] px-4 py-3 text-left', ticket?.id === t.id ? 'border-l-orange bg-[#fdf1e2]' : 'border-l-transparent')} data-testid={`button-ticket-${t.id}`}>
            <span className="flex justify-between text-[11px] text-[#6b7d8d]"><span>{code(t)}</span><span>{age(lastActivity(t))}</span></span>
            <span className="block text-[12.5px] font-bold text-navy">{t.title}</span>
            <span className="mt-1 flex justify-between text-[11px] text-[#6b7d8d]"><span>{clientName(t.clientId)}</span><b className={cn('capitalize', isHigh(t) && 'text-[#a11d1d]')}>{priority(t)}</b></span>
          </button></li>
        ))}</ul>
        {!shown.length && <Nothing>No tickets in this view.</Nothing>}
      </section>
      {ticket && (
        <section className="sw-panel min-w-0 overflow-hidden">
          <div className="border-b border-[#edf0f2] p-4">
            <div className="flex justify-between gap-3"><p className="text-[11.5px] text-[#6b7d8d]">{code(ticket)} · {text(ticket.data.category, 'Other')} · {clientName(ticket.clientId)}</p><Chip tone={isHigh(ticket) ? 'red' : 'grey'}>{priority(ticket)}</Chip></div>
            <h2 className="mt-1 text-[17px] font-bold text-navy">{ticket.title}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-[12px]">Status<select className="sw-field !w-auto" value={ticket.status} onChange={(e) => save.patch(ticket, { status: e.target.value })} data-testid="select-ticket-status">{Object.entries(ticketStatus).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
              <label className="flex items-center gap-2 text-[12px]">Assignee<select className="sw-field !w-auto" value={ticket.assignedTo ?? ''} onChange={(e) => save.patch(ticket, { assignedTo: e.target.value || null })} data-testid="select-ticket-assignee"><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
              {linked ? <span className="text-[12px] font-bold text-[#1f7a45]">Linked to a task</span> : <button type="button" className="sw-button" disabled={save.busy} onClick={() => save.add({ kind: 'task', title: `Follow up ${code(ticket)}: ${ticket.title}`.slice(0, 200), status: 'todo', clientId: ticket.clientId, assignedTo: ticket.assignedTo, data: { ticketId: ticket.id, category: 'Ticket', dueAt: iso() } })}>Link to task</button>}
            </div>
          </div>
          <div className="space-y-3 bg-[#f7f9fa] p-4">
            <div className="max-w-[85%] rounded-xl border border-[#e3e8ec] bg-white p-3 text-[12.5px]"><b>{text(ticket.data.openedBy, `${clientName(ticket.clientId)} (client)`)}</b><span className="float-right text-[11px] text-[#6b7d8d]">{stamp(ticket.createdAt)}</span><p className="mt-1.5 whitespace-pre-wrap">{text(ticket.data.message, 'No description.')}</p>
              {files.map((f) => <a key={f.objectPath} className="mt-2 block font-bold text-rust underline" href={`/api/storage${f.objectPath}`} download={f.name}>{f.name}</a>)}
            </div>
            {list<Activity>(ticket.data.activity).map((a, i) => (
              <div key={i} className={cn('max-w-[85%] rounded-xl border p-3 text-[12.5px]', a.type === 'note' ? 'ml-auto border-dashed border-orange bg-[#fdf6ea]' : a.staff ? 'ml-auto border-navy bg-navy text-white' : 'border-[#e3e8ec] bg-white')}>
                <b>{a.type === 'note' ? `Internal note · ${a.author}` : a.author}</b><span className="float-right pl-3 text-[11px] opacity-70">{stamp(a.createdAt)}</span><p className="mt-1.5 whitespace-pre-wrap">{a.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="border-t border-[#edf0f2] p-4">
            <div className="mb-2 flex gap-2"><Pill active={mode === 'reply'} onClick={() => setMode('reply')}>Reply to client</Pill><Pill active={mode === 'note'} onClick={() => setMode('note')}>Internal note</Pill></div>
            <textarea aria-label="Reply" className="sw-field min-h-20" placeholder="Write a reply…" value={body} onChange={(e) => setBody(e.target.value)} data-testid="input-ticket-reply" />
            <div className="mt-2 flex items-center justify-between gap-3"><span className="text-[11px] text-[#6b7d8d]">{mode === 'reply' ? 'Shown in the client portal. No email is sent.' : 'Only the team can see this.'}</span><button type="submit" className="sw-button sw-button-primary" disabled={!body.trim() || save.busy}>{mode === 'reply' ? 'Send reply' : 'Add note'}</button></div>
          </form>
        </section>
      )}
      {adding && (
        <Modal title="New ticket" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Client<select required className="sw-field mt-1" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">Select client</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
            <label className={label}>Category<select className="sw-field mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['EPF', 'ESI', 'Payroll', 'Labour Code', 'Notice', 'EOR', 'Other'].map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className={label}>Priority<select className="sw-field mt-1" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{['low', 'medium', 'high'].map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className={label}>Subject<input required className="sw-field mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className={cn(label, 'sm:col-span-2')}>Details<textarea className="sw-field mt-1 min-h-20" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
            <button type="submit" className="sw-button sw-button-primary sm:col-span-2" disabled={save.busy}>Create ticket</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
