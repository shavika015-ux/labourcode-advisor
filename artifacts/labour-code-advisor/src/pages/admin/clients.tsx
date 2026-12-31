import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { cn } from '@/lib/utils';
import { code, due, iso, list, num, short, stamp, taskOpen, text, useSave, type Activity, type Rec, type StaffData } from '../staff/data';
import { Chip, Nothing, PanelHead, Pill } from '../staff/ui';
import { Modal, initials, label, useTeam } from './common';
import { ticketStatus } from './dashboard';

const TABS = ['Overview', 'Contacts', 'Branches', 'Services', 'Documents', 'Tickets', 'Tasks'] as const;
interface Branch { name: string; state: string; employees: number }
interface Contact { name: string; role: string; email: string; phone: string }
interface Attachment { objectPath: string; name: string; uploadedAt: string }

export function Clients({ data }: { data: StaffData }) {
  const save = useSave();
  const { team, nameOf } = useTeam();
  const locationSearch = useSearch();
  const [selected, setSelected] = useState(Number(new URLSearchParams(locationSearch).get('id')) || 0);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Record<string, string> | null>(null);
  const [branch, setBranch] = useState<Record<string, string> | null>(null);
  const [contact, setContact] = useState<Record<string, string> | null>(null);
  const [service, setService] = useState('');
  useEffect(() => {
    setSelected(Number(new URLSearchParams(locationSearch).get('id')) || 0);
  }, [locationSearch]);
  const client = data.clients.find((c) => c.id === selected) ?? data.clients.find((c) => c.data.branches) ?? data.clients[0];
  const shown = data.clients.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));

  const create = () => {
    const title = window.prompt('Company name');
    if (title?.trim()) save.add({ kind: 'client', title: title.trim(), status: 'active', data: {} });
  };
  if (!client) return <div className="sw-panel p-6 text-sm">No client records yet. <button type="button" className="font-bold underline" onClick={create}>Add a client</button></div>;

  const d = client.data;
  const tickets = data.tickets.filter((t) => t.clientId === client.id);
  const tasks = data.tasks.filter((t) => t.clientId === client.id);
  const time = data.time.filter((t) => t.clientId === client.id && text(t.data.date).startsWith(iso().slice(0, 7)));
  const branches = list<Branch>(d.branches);
  const contacts = list<Contact>(d.contacts);
  const services = list<string>(d.services);
  const files = tickets.flatMap((t) => list<Attachment>(t.data.attachments));
  const timeline = [
    ...tickets.map((t) => ({ at: t.createdAt, what: `Ticket ${code(t)} opened – ${t.title}` })),
    ...tasks.filter((t) => t.status === 'done').map((t) => ({ at: text(t.data.completedAt, t.updatedAt), what: `Task completed – ${t.title}` })),
    ...list<Activity>(d.myNotes).map((n) => ({ at: n.createdAt ?? '', what: `Note: ${n.body}` })),
    ...files.map((f) => ({ at: f.uploadedAt, what: `Document uploaded – ${f.name}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const patch = (changes: Record<string, unknown>, done?: () => void) => save.patch(client, { data: changes }, done);

  const saveDetails = (event: FormEvent) => {
    event.preventDefault();
    const { title, manager, status, ...rest } = editing!;
    const changes = { ...rest, employees: Number(rest.employees) || 0, relationshipManager: manager ? nameOf(manager) : '' };
    save.patch(client, { data: changes, title, status, assignedTo: manager || null }, () => setEditing(null));
  };
  const companyFields: [string, string][] = [['parentCountry', 'Parent country'], ['constitution', 'Constitution'], ['employees', 'Employees'], ['states', 'States'], ['mainContact', 'Primary contact'], ['groupCompanies', 'Group companies']];
  const rows = (items: Rec[], empty: string, kind: 'tickets' | 'tasks') => items.length ? <ul className="divide-y divide-[#edf0f2]">{items.map((item) => <li key={item.id}><Link href={`/portal/admin/${kind}?id=${item.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#f5f1e9]"><span className="text-[12.5px] font-bold text-navy">{item.title}<span className="block text-[11px] font-normal text-[#6b7d8d]">{kind === 'tickets' ? code(item) : due(item) ? `Due ${short(due(item))}` : 'No due date'} · {nameOf(item.assignedTo)}</span></span><Chip tone={kind === 'tasks' && !taskOpen(item) ? 'green' : 'amber'}>{ticketStatus[item.status] ?? item.status.replace('_', ' ')}</Chip></Link></li>)}</ul> : <Nothing>{empty}</Nothing>;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sw-panel">
        <div className="space-y-2 p-3"><h1 className="text-[18px] font-bold text-navy">Clients ({data.clients.length})</h1><input aria-label="Search clients" className="sw-field" placeholder="Search clients" value={search} onChange={(e) => setSearch(e.target.value)} /><button type="button" className="sw-button w-full" onClick={create}>+ Add client</button></div>
        <ul>{shown.map((c) => <li key={c.id}><button type="button" onClick={() => setSelected(c.id)} className={cn('w-full border-l-[3px] border-t border-t-[#edf0f2] px-3 py-2.5 text-left text-[12.5px] font-bold text-navy', c.id === client.id ? 'border-l-orange bg-[#fdf1e2]' : 'border-l-transparent')} data-testid={`button-client-${c.id}`}>{c.title}<span className="block text-[11px] font-normal text-[#6b7d8d]">{text(c.data.states, c.status)}</span></button></li>)}</ul>
      </aside>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-navy font-bold text-white">{initials(client.title)}</span>
          <div className="min-w-0 flex-1"><h2 className="text-[21px] font-bold text-navy">{client.title} <Chip tone={client.status === 'active' ? 'green' : 'grey'}>{client.status}</Chip></h2><p className="text-[12px] text-[#6b7d8d]">{text(d.about, 'Client record')}</p></div>
          <button type="button" className="sw-button" onClick={() => setEditing({ title: client.title, status: client.status, manager: client.assignedTo ?? '', about: text(d.about), ...Object.fromEntries(companyFields.map(([k]) => [k, String(d[k] ?? '')])) })}>Edit</button>
          <Link href={`/portal/admin/tasks?new=1&client=${client.id}`} className="sw-button sw-button-primary">+ Task</Link>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">{TABS.map((t) => <Pill key={t} active={tab === t} onClick={() => setTab(t)}>{t}</Pill>)}</div>

        {tab === 'Overview' && (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <div className="space-y-4">
              <section className="sw-panel pb-4"><PanelHead title="Company details" />
                <dl className="grid grid-cols-2 gap-3 px-4 text-[12.5px]">{[...companyFields.map(([k, n]) => [n, String(d[k] || '—')]), ['Assigned manager', nameOf(client.assignedTo)]].map(([k, v]) => <div key={k}><dt className="text-[11px] text-[#6b7d8d]">{k}</dt><dd className="font-bold text-navy">{v}</dd></div>)}</dl>
              </section>
              <section className="sw-panel pb-3"><PanelHead title="Active services" /><div className="flex flex-wrap gap-2 px-4">{services.map((s) => <Chip key={s} tone="amber">{s}</Chip>)}{!services.length && <span className="text-[12px] text-[#6b7d8d]">Add services under the Services tab.</span>}</div></section>
            </div>
            <section className="sw-panel pb-3"><PanelHead title="Timeline"><span className="text-[11.5px] text-[#6b7d8d]">{time.reduce((s, t) => s + num(t.data.durationHours), 0).toFixed(1)} h logged this month</span></PanelHead>
              <ul className="space-y-3 px-4">{timeline.map((t, i) => <li key={i} className="border-l-2 border-orange pl-3 text-[12.5px] text-navy">{t.what}<span className="block text-[11px] text-[#6b7d8d]">{stamp(t.at)}</span></li>)}{!timeline.length && <li className="text-[12px] text-[#6b7d8d]">Activity appears here as work is recorded.</li>}</ul>
            </section>
          </div>
        )}
        {tab === 'Contacts' && (
          <section className="sw-panel pb-3"><PanelHead title="Contacts"><button type="button" className="sw-button" onClick={() => setContact({ name: '', role: '', email: '', phone: '' })}>+ Add contact</button></PanelHead>
            <ul className="divide-y divide-[#edf0f2]">{[...(d.mainContact ? [{ name: text(d.mainContact), role: 'Primary contact', email: text(d.email), phone: text(d.phone) }] : []), ...contacts].map((c, i) => <li key={i} className="px-4 py-3 text-[12.5px]"><b className="text-navy">{c.name}</b><span className="block text-[11.5px] text-[#6b7d8d]">{[c.role, c.email, c.phone].filter(Boolean).join(' · ')}</span></li>)}</ul>
          </section>
        )}
        {(tab === 'Branches' || tab === 'Overview') && (
          <section className={cn('sw-panel pb-3', tab === 'Overview' && 'mt-4')}><PanelHead title="Branches"><button type="button" className="sw-button" onClick={() => setBranch({ name: '', state: '', employees: '' })}>+ Add branch</button></PanelHead>
            <ul className="divide-y divide-[#edf0f2]">{branches.map((b, i) => <li key={i} className="grid grid-cols-3 gap-2 px-4 py-2.5 text-[12.5px]"><b className="text-navy">{b.name}</b><span>{b.state}</span><span className="text-right">{b.employees} employees</span></li>)}</ul>{!branches.length && <Nothing>Add the first branch of this client.</Nothing>}
          </section>
        )}
        {tab === 'Services' && (
          <section className="sw-panel p-4">
            <ul className="space-y-2">{services.map((s) => <li key={s} className="flex items-center justify-between rounded-lg border border-[#edf0f2] px-3 py-2 text-[12.5px] font-bold">{s}<button type="button" className="text-[11px] text-rust underline" onClick={() => window.confirm(`Remove ${s}?`) && patch({ services: services.filter((x) => x !== s) })}>Remove</button></li>)}</ul>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (service.trim()) patch({ services: [...services, service.trim()] }, () => setService('')); }}><input aria-label="Service name" className="sw-field" placeholder="Add a service" value={service} onChange={(e) => setService(e.target.value)} /><button type="submit" className="sw-button">Add</button></form>
          </section>
        )}
        {tab === 'Documents' && <section className="sw-panel">{files.length ? <ul className="divide-y divide-[#edf0f2]">{files.map((f) => <li key={f.objectPath} className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px]"><b>{f.name}</b><a className="sw-button" href={`/api/storage${f.objectPath}`} download={f.name}>Download</a></li>)}</ul> : <Nothing>Files that the client attaches to tickets appear here.</Nothing>}</section>}
        {tab === 'Tickets' && <section className="sw-panel">{rows(tickets, 'This client has no tickets.', 'tickets')}</section>}
        {tab === 'Tasks' && <section className="sw-panel">{rows(tasks, 'This client has no tasks.', 'tasks')}</section>}
      </div>
      {editing && (
        <Modal title="Edit client" onClose={() => setEditing(null)}>
          <form onSubmit={saveDetails} className="grid gap-3 sm:grid-cols-2">
            {[['title', 'Company name'], ['about', 'One-line description'], ...companyFields].map(([k, n]) => <label key={k} className={label}>{n}<input className="sw-field mt-1" required={k === 'title'} value={editing[k]} onChange={(e) => setEditing({ ...editing, [k]: e.target.value })} /></label>)}
            <label className={label}>Assigned manager<select className="sw-field mt-1" value={editing.manager} onChange={(e) => setEditing({ ...editing, manager: e.target.value })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label className={label}>Status<select className="sw-field mt-1" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>{['active', 'prospect', 'inactive'].map((s) => <option key={s}>{s}</option>)}</select></label>
            <button type="submit" className="sw-button sw-button-primary sm:col-span-2" disabled={save.busy}>Save</button>
          </form>
        </Modal>
      )}
      {branch && <Modal title="Add branch" onClose={() => setBranch(null)}><form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); patch({ branches: [...branches, { ...branch, employees: Number(branch.employees) || 0 }] }, () => setBranch(null)); }}>{[['name', 'Branch'], ['state', 'State'], ['employees', 'Employees']].map(([k, n]) => <label key={k} className={label}>{n}<input required className="sw-field mt-1" type={k === 'employees' ? 'number' : 'text'} value={branch[k]} onChange={(e) => setBranch({ ...branch, [k]: e.target.value })} /></label>)}<button type="submit" className="sw-button sw-button-primary">Add branch</button></form></Modal>}
      {contact && <Modal title="Add contact" onClose={() => setContact(null)}><form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); patch({ contacts: [...contacts, contact] }, () => setContact(null)); }}>{[['name', 'Name'], ['role', 'Designation'], ['email', 'Email'], ['phone', 'Phone']].map(([k, n]) => <label key={k} className={label}>{n}<input required={k === 'name'} className="sw-field mt-1" value={contact[k]} onChange={(e) => setContact({ ...contact, [k]: e.target.value })} /></label>)}<button type="submit" className="sw-button sw-button-primary">Add contact</button></form></Modal>}
    </div>
  );
}
