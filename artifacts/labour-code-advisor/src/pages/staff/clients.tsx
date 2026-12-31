import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { cn } from '@/lib/utils';
import { code, due, iso, isHigh, list, needsMe, overdue, short, stamp, taskOpen, text, ticketOpen, useSave, type Rec, type StaffData } from './data';
import { dueChip, priorityTone } from './dashboard';
import { Chip, Nothing, PanelHead } from './ui';

export function clientStatus(data: StaffData, client: Rec): [string, string] {
  if (client.data.stage) return [text(client.data.stage), 'text-[#96560b]'];
  const tasks = data.tasks.filter((task) => task.clientId === client.id && taskOpen(task));
  const attention = tasks.filter(overdue).length + data.tickets.filter((ticket) => ticket.clientId === client.id && needsMe(ticket) && isHigh(ticket)).length;
  if (attention) return [`${attention} ${attention === 1 ? 'item needs' : 'items need'} attention`, 'text-[#a11d1d]'];
  const today = tasks.filter((task) => due(task) === iso()).length;
  return today ? [`${today} due today`, 'text-[#96560b]'] : ['On track', 'text-[#1f7a45]'];
}

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function ClientsPage({ data }: { data: StaffData }) {
  const locationSearch = useSearch();
  const requested = Number(new URLSearchParams(locationSearch).get('id'));
  const [selectedId, setSelectedId] = useState(requested);
  useEffect(() => setSelectedId(Number(new URLSearchParams(locationSearch).get('id')) || 0), [locationSearch]);
  const selected = data.clients.find((client) => client.id === selectedId) ?? data.clients[0];

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[260px_1fr]">
      <section className="sw-panel overflow-hidden">
        <div className="p-4"><h1 className="text-[22px] font-bold text-navy">My clients</h1><p className="text-[11.5px] text-[#6b7d8d]">{data.clients.length} clients assigned to you</p></div>
        <ul className="divide-y divide-[#edf0f2] border-y border-[#edf0f2]">
          {data.clients.map((client) => {
            const [label, tone] = clientStatus(data, client);
            return (
              <li key={client.id}>
                <button type="button" aria-pressed={selected?.id === client.id} onClick={() => setSelectedId(client.id)} className={cn('flex w-full items-center gap-3 border-l-[3px] px-3 py-2.5 text-left', selected?.id === client.id ? 'border-orange bg-[#fdf1e2]' : 'border-transparent hover:bg-[#f8f9f8]')} data-testid={`button-select-client-${client.id}`}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy text-[11px] font-bold text-white">{initials(client.title)}</span>
                  <span className="min-w-0"><b className="block truncate text-[12.5px] text-navy">{client.title}</b><span className={cn('block text-[11px] font-semibold', tone)}>{label}</span></span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="p-4 text-[11px] leading-relaxed text-[#6b7d8d]">You can’t see clients assigned to other staff. Ask your manager if you need access.</p>
      </section>
      {selected && <ClientDetail key={selected.id} data={data} client={selected} />}
    </div>
  );
}

function ClientDetail({ data, client }: { data: StaffData; client: Rec }) {
  const save = useSave();
  const [note, setNote] = useState('');
  const notes = list<{ body: string; createdAt: string }>(client.data.myNotes);
  const work = [
    ...data.tasks.filter((task) => task.clientId === client.id && taskOpen(task)).map((task) => {
      const [label, tone] = dueChip(task);
      return { key: `t${task.id}`, title: task.title, sub: `Task${due(task) ? ` · due ${short(due(task))}` : ''}`, label, tone, href: '/portal/staff/tasks' };
    }),
    ...data.tickets.filter((ticket) => ticket.clientId === client.id && ticketOpen(ticket)).map((ticket) => ({
      key: `k${ticket.id}`, title: ticket.title, sub: `Ticket ${code(ticket)}`, href: `/portal/staff/tickets?id=${ticket.id}`,
      label: ticket.status === 'waiting_on_client' ? 'Waiting on client' : text(ticket.data.priority, 'medium'),
      tone: ticket.status === 'waiting_on_client' ? 'grey' as const : priorityTone(ticket),
    })),
  ];
  const add = (event: FormEvent) => {
    event.preventDefault();
    save.patch(client, { data: { myNotes: [...notes, { body: note.trim(), createdAt: new Date().toISOString() }] } }, () => setNote(''));
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-[21px] font-bold text-navy">{client.title}</h2><p className="text-[12px] text-[#6b7d8d]">{text(client.data.about, 'Assigned client account')}</p></div>
        <div className="flex gap-2"><Link href="/portal/staff/tickets" className="sw-button">My tickets</Link><Link href="/portal/staff/tasks" className="sw-button sw-button-primary">My tasks</Link></div>
      </div>
      <section className="sw-panel pb-4">
        <PanelHead title="Client details" />
        <dl className="grid gap-3 px-4 sm:grid-cols-3">
          {[['Employees', String(client.data.employees ?? 'Not recorded')], ['States', text(client.data.states, 'Not recorded')], ['Main contact', text(client.data.mainContact, 'Not recorded')], ['Assigned to', 'You']].map(([label, value]) => (
            <div key={label}><dt className="text-[11px] text-[#6b7d8d]">{label}</dt><dd className="text-[12.5px] font-semibold text-navy">{value}</dd></div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-1.5 px-4">{list<string>(client.data.services).map((service) => <span key={service} className="rounded-md bg-[#fdf1e2] px-2.5 py-1.5 text-[11px] font-bold text-[#96560b]">{service}</span>)}</div>
      </section>
      <div className="grid items-start gap-3 xl:grid-cols-[1.2fr_1fr]">
        <section className="sw-panel pb-2">
          <PanelHead title="My open work here" />
          {work.map((item) => (
            <Link key={item.key} href={item.href} className="flex items-center justify-between gap-3 border-t border-[#edf0f2] px-4 py-2.5 hover:bg-[#f8f9f8]">
              <span><b className="block text-[12.5px] text-navy">{item.title}</b><span className="text-[11px] text-[#6b7d8d]">{item.sub}</span></span><Chip tone={item.tone}>{item.label}</Chip>
            </Link>
          ))}
          {!work.length && <Nothing>All work for this client is complete</Nothing>}
        </section>
        <section className="sw-panel p-4">
          <h3 className="text-[14px] font-bold text-navy">My notes</h3>
          {notes.map((item) => <div key={item.createdAt} className="mt-2 rounded-lg bg-[#f5f7f9] p-3 text-[12.5px] text-navy">{item.body}<span className="mt-1 block text-[10.5px] text-[#6b7d8d]">{stamp(item.createdAt)}</span></div>)}
          <form onSubmit={add} className="mt-2">
            <textarea aria-label="Note about this client" className="sw-field min-h-16" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note about this client…" />
            <button type="submit" className="sw-button mt-2" disabled={!note.trim() || save.busy}>Save note</button>
          </form>
        </section>
      </div>
    </div>
  );
}
