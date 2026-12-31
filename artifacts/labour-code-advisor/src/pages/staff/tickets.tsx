import { useEffect, useState, type FormEvent } from 'react';
import { useUser } from '@/lib/auth-context';
import { useSearch } from 'wouter';
import { FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { age, code, lastActivity, list, needsMe, priority, stamp, text, ticketOpen, useSave, type Activity, type Rec, type StaffData } from './data';
import { priorityTone } from './dashboard';
import { Chip, Nothing, Pill } from './ui';

const statuses = [['open', 'Open'], ['in_progress', 'Waiting on you'], ['waiting_on_client', 'Waiting on client'], ['resolved', 'Resolved'], ['closed', 'Closed']];
const stateLabel = (ticket: Rec) => (ticket.status === 'waiting_on_client' ? 'Waiting on client' : ticketOpen(ticket) ? 'Waiting on you' : 'Resolved');

export function TicketsPage({ data }: { data: StaffData }) {
  const locationSearch = useSearch();
  const requested = Number(new URLSearchParams(locationSearch).get('id'));
  const [filter, setFilter] = useState<'all' | 'me' | 'client' | 'resolved'>('all');
  const [selectedId, setSelectedId] = useState(requested);
  useEffect(() => setSelectedId(Number(new URLSearchParams(locationSearch).get('id')) || 0), [locationSearch]);
  const groups = {
    all: data.tickets.filter(ticketOpen),
    me: data.tickets.filter(needsMe),
    client: data.tickets.filter((ticket) => ticket.status === 'waiting_on_client'),
    resolved: data.tickets.filter((ticket) => !ticketOpen(ticket)),
  };
  const shown = [...groups[filter]].sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
  const selected = data.tickets.find((ticket) => ticket.id === selectedId) ?? shown[0];
  const clientName = (ticket: Rec) => data.clients.find((client) => client.id === ticket.clientId)?.title ?? 'Internal';

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[300px_1fr]">
      <section className="sw-panel overflow-hidden">
        <div className="p-4 pb-3">
          <h1 className="text-[22px] font-bold text-navy">My tickets</h1>
          <p className="text-[11.5px] text-[#6b7d8d]">Only tickets assigned to you</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {([['all', 'All'], ['me', 'Needs me'], ['client', 'Waiting on client'], ['resolved', 'Resolved']] as const).map(([value, label]) => (
              <Pill key={value} active={filter === value} onClick={() => { setFilter(value); setSelectedId(0); }}>{label} ({groups[value].length})</Pill>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-[#edf0f2] border-t border-[#edf0f2]">
          {shown.map((ticket) => (
            <li key={ticket.id}>
              <button type="button" aria-pressed={selected?.id === ticket.id} onClick={() => setSelectedId(ticket.id)} className={cn('w-full border-l-[3px] px-4 py-3 text-left', selected?.id === ticket.id ? 'border-orange bg-[#fdf1e2]' : 'border-transparent hover:bg-[#f8f9f8]')} data-testid={`button-ticket-${ticket.id}`}>
                <span className="flex justify-between text-[11px] text-[#6b7d8d]"><span>{code(ticket)}</span><span>{age(lastActivity(ticket))}</span></span>
                <span className="mt-0.5 block text-[12.5px] font-bold text-navy">{ticket.title}</span>
                <span className="mt-1 flex justify-between text-[11px] text-[#6b7d8d]"><span>{clientName(ticket)}</span><b className={cn('capitalize', priorityTone(ticket) === 'red' && 'text-[#a11d1d]', priorityTone(ticket) === 'amber' && 'text-[#96560b]')}>{priority(ticket)}</b></span>
                <span className="block text-[11px] text-[#6b7d8d]">{stateLabel(ticket)}</span>
              </button>
            </li>
          ))}
          {!shown.length && <Nothing>No tickets match this filter</Nothing>}
        </ul>
      </section>
      {selected && <Conversation key={selected.id} ticket={selected} client={clientName(selected)} contact={text(data.clients.find((client) => client.id === selected.clientId)?.data.mainContact, 'Client').split(',')[0]} />}
    </div>
  );
}

function Conversation({ ticket, client, contact }: { ticket: Rec; client: string; contact: string }) {
  const { user } = useUser();
  const save = useSave();
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  const [body, setBody] = useState('');
  const activity = list<Activity>(ticket.data.activity);
  const files = list<{ objectPath: string; name: string }>(ticket.data.attachments);
  const me = user?.fullName || user?.emailAddress || 'Staff';
  const entry = (type: string, message: string): Activity => ({ type, body: message, author: me, authorId: user?.id, staff: true, createdAt: new Date().toISOString() });

  const send = (event: FormEvent) => {
    event.preventDefault();
    const status = mode === 'reply' && ticketOpen(ticket) ? 'waiting_on_client' : undefined;
    save.patch(ticket, { status, data: { activity: [...activity, entry(mode, body.trim())] } }, () => setBody(''));
  };
  const reassign = () => save.patch(ticket, { data: { reassignRequested: true, activity: [...activity, entry('note', 'Asked the manager to reassign this ticket.')] } });

  return (
    <section className="sw-panel overflow-hidden">
      <div className="p-4">
        <div className="flex justify-between gap-3"><p className="text-[11.5px] text-[#6b7d8d]">{code(ticket)} · {text(ticket.data.category, 'General')} · {client}</p><Chip tone={priorityTone(ticket)}>{priority(ticket)}</Chip></div>
        <h2 className="mt-0.5 text-[18px] font-bold text-navy">{ticket.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
          <label className="flex items-center gap-2 text-[#41576b]">Status<select className="sw-field !w-auto" value={ticket.status} disabled={save.busy} onChange={(e) => save.patch(ticket, { status: e.target.value })} data-testid="select-ticket-status">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <span className="rounded-lg bg-[#eef1f5] px-3 py-2 font-bold text-[#41576b]">Assigned to you</span>
          <button type="button" className="sw-button" disabled={save.busy || Boolean(ticket.data.reassignRequested)} onClick={reassign}>{ticket.data.reassignRequested ? 'Reassignment requested' : 'Ask manager to reassign'}</button>
        </div>
      </div>
      <div className="space-y-3 border-y border-[#edf0f2] bg-[#f5f7f9] p-4">
        <Bubble who={`${contact} (client)`} at={ticket.createdAt}>
          {text(ticket.data.message, ticket.title)}
          {files.map((file) => <a key={file.objectPath} className="mt-2 flex items-center gap-1.5 font-bold text-rust underline" href={`/api/storage${file.objectPath}`} download={file.name}><FileText size={13} />{file.name}</a>)}
        </Bubble>
        {activity.map((item, index) => {
          const mine = item.authorId === user?.id;
          const kind = item.type === 'note' ? 'note' : item.staff || mine ? 'staff' : 'client';
          return <Bubble key={index} kind={kind} at={item.createdAt} who={kind === 'note' ? `Internal note · ${mine ? 'You' : item.author}` : mine ? 'You' : kind === 'client' ? `${item.author} (client)` : item.author ?? 'Staff'}>{item.body}</Bubble>;
        })}
      </div>
      <form onSubmit={send} className="p-4">
        <div className="flex gap-1.5">
          {(['reply', 'note'] as const).map((value) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={cn('rounded-lg px-3 py-1.5 text-[11.5px] font-bold', mode === value ? 'bg-navy text-white' : 'bg-[#eef1f5] text-[#41576b]')}>{value === 'reply' ? 'Reply to client' : 'Internal note'}</button>)}
        </div>
        <textarea aria-label={mode === 'reply' ? 'Reply' : 'Internal note'} className="sw-field mt-2 min-h-20" maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={mode === 'reply' ? 'Write a reply…' : 'Only your team sees this…'} data-testid="input-ticket-reply" />
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#6b7d8d]">{mode === 'reply' ? 'Shown in the client portal. No email is sent.' : 'The client never sees internal notes.'}</span>
          <button type="submit" className="btn btn-orange btn-sm disabled:opacity-60" disabled={!body.trim() || save.busy}>{mode === 'reply' ? 'Send reply' : 'Save note'}</button>
        </div>
      </form>
    </section>
  );
}

function Bubble({ who, at, kind = 'client', children }: { who: string; at?: string; kind?: 'client' | 'staff' | 'note'; children: React.ReactNode }) {
  return (
    <div className={cn('max-w-[90%] rounded-xl border p-3 text-[12.5px]', kind === 'staff' && 'ml-auto border-navy bg-navy text-white', kind === 'note' && 'ml-auto border-dashed border-orange bg-[#fdf6e6] text-navy', kind === 'client' && 'border-[#e2e7eb] bg-white text-navy')}>
      <div className="mb-1 flex justify-between gap-4 text-[11px]"><b>{who}</b><time className="opacity-70">{stamp(at)}</time></div>
      <div className="whitespace-pre-wrap">{children}</div>
    </div>
  );
}
