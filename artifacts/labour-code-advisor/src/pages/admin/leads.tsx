import { useEffect, useState, type FormEvent } from 'react';
import { useSearch } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getListAdminLeadsQueryKey, useCreateAdminLead, useListAdminLeads, useUpdateAdminLead, type AdminLead } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';
import { iso, short, stamp, useSave } from '../staff/data';
import { Chip, Nothing, Pill, Title } from '../staff/ui';
import { Modal, api, downloadCsv, label, useTeam } from './common';
import { source } from './dashboard';

type Stage = 'new' | 'contacted' | 'proposal' | 'won' | 'lost';
const STAGES: [Stage, string][] = [['new', 'New'], ['contacted', 'Contacted'], ['proposal', 'Proposal sent'], ['won', 'Won'], ['lost', 'Lost']];
const stageName = Object.fromEntries(STAGES) as Record<string, string>;
interface Note { body: string; author: string; createdAt: string }
const EMPTY = { name: '', email: '', company: '', service: '' };

export function Leads() {
  const client = useQueryClient();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const query = useListAdminLeads();
  const leads = query.data ?? [];
  const notes = useQuery({ queryKey: ['lead-notes'], queryFn: () => api<{ id: number; activity: Note[] }[]>('/admin/leads/activity') });
  const { team, nameOf } = useTeam();
  const update = useUpdateAdminLead();
  const create = useCreateAdminLead();
  const save = useSave();
  const [view, setView] = useState<'pipeline' | 'list'>('pipeline');
  const [filters, setFilters] = useState({ source: '', service: '', country: '', owner: '' });
  const [selected, setSelected] = useState<number | null>(Number(params.get('id')) || null);
  const [adding, setAdding] = useState(params.has('new'));
  const [form, setForm] = useState(EMPTY);
  const [note, setNote] = useState('');

  const refresh = () => client.invalidateQueries({ queryKey: getListAdminLeadsQueryKey() });
  const patch = (id: number, data: Parameters<typeof update.mutate>[0]['data']) => update.mutate({ id, data }, { onSuccess: () => void refresh(), onError: () => window.alert('The lead could not be updated.') });
  const values = (pick: (l: AdminLead) => string | null | undefined) => [...new Set(leads.map(pick).filter(Boolean) as string[])].sort();
  const shown = leads.filter((l) => (!filters.source || l.type === filters.source) && (!filters.service || l.service === filters.service) && (!filters.country || l.location === filters.country) && (!filters.owner || (l.assignedTo ?? 'none') === filters.owner));
  const emails = leads.map((l) => l.email.toLowerCase());
  const duplicate = (l: AdminLead) => emails.filter((e) => e === l.email.toLowerCase()).length > 1;
  const lead = leads.find((l) => l.id === selected) ?? shown.find((l) => l.leadStage === 'proposal') ?? shown[0];
  const activity = lead ? [...(notes.data?.find((n) => n.id === lead.id)?.activity ?? []), { body: `Lead created from ${source(lead.type).toLowerCase()}`, author: 'System', createdAt: lead.createdAt }].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];

  useEffect(() => {
    setSelected(Number(params.get('id')) || null);
  }, [search]);

  const add = (event: FormEvent) => {
    event.preventDefault();
    create.mutate({ data: { ...form, type: 'contact', leadStage: 'new' } }, { onSuccess: () => { setAdding(false); setForm(EMPTY); void refresh(); }, onError: () => window.alert('The lead was not saved. Check the details.') });
  };
  const convert = (l: AdminLead) => {
    if (!window.confirm(`Create a client record for ${l.company || l.name || l.email} and mark this lead Won?`)) return;
    save.add({ kind: 'client', title: l.company || l.name || l.email, status: 'active', data: { mainContact: l.name ?? '', email: l.email, phone: l.phone ?? '', services: l.service ? [l.service] : [] } }, () => patch(l.id, { leadStage: 'won' }));
  };
  const select = (key: keyof typeof filters, all: string, options: [string, string][]) => (
    <select aria-label={all} className="sw-field !w-auto" value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}><option value="">{all}</option>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
  );

  if (query.isLoading) return <p role="status" className="sw-panel p-6 text-sm">Loading leads…</p>;
  return (
    <>
      <Title title="Leads" sub={`${leads.length} enquiries`}>
        <Pill active={view === 'pipeline'} onClick={() => setView('pipeline')}>Pipeline</Pill><Pill active={view === 'list'} onClick={() => setView('list')}>List</Pill>
        <button type="button" className="sw-button" onClick={() => downloadCsv('leads.csv', [['Name', 'Email', 'Company', 'Service', 'Country', 'Source', 'Stage', 'Owner', 'Created'], ...shown.map((l) => [l.name ?? '', l.email, l.company ?? '', l.service ?? '', l.location ?? '', source(l.type), stageName[l.leadStage], nameOf(l.assignedTo), iso(new Date(l.createdAt))])])}>Export Excel</button>
        <button type="button" className="sw-button sw-button-primary" onClick={() => setAdding(true)} data-testid="button-add-lead">+ Add lead</button>
      </Title>
      <div className="mb-4 flex flex-wrap gap-2">
        {select('source', 'All sources', values((l) => l.type).map((v) => [v, source(v)]))}
        {select('service', 'All services', values((l) => l.service).map((v) => [v, v]))}
        {select('country', 'All countries', values((l) => l.location).map((v) => [v, v]))}
        {select('owner', 'All owners', [['none', 'Unassigned'], ...team.map((m): [string, string] => [m.id, m.name])])}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        {view === 'pipeline' ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.slice(0, 4).map(([stage, name]) => {
              const items = shown.filter((l) => l.leadStage === stage);
              return (
                <section key={stage} className="rounded-xl bg-[#e9edf1] p-2">
                  <h2 className="flex justify-between px-2 py-1 text-[12.5px] font-bold text-navy">{name}<span>{items.length}</span></h2>
                  <div className="space-y-2">{items.map((l) => (
                    <button key={l.id} type="button" onClick={() => setSelected(l.id)} className={cn('block w-full rounded-xl border-2 bg-white p-3 text-left', lead?.id === l.id ? 'border-orange' : 'border-transparent')} data-testid={`card-lead-${l.id}`}>
                      <b className="block text-[12.5px] text-navy">{l.company || l.name || l.email}</b>
                      <span className="block text-[11px] text-[#6b7d8d]">{[l.name, l.location].filter(Boolean).join(' · ')}</span>
                      {l.service && <span className="mt-1.5 block"><Chip>{l.service}</Chip></span>}
                      <span className="mt-2 flex justify-between text-[10.5px] text-[#6b7d8d]"><span>{source(l.type)}</span><span>{nameOf(l.assignedTo)}</span></span>
                      {duplicate(l) && <span className="mt-1.5 block text-[10.5px] font-bold text-[#a11d1d]">⚠ Email matches another lead</span>}
                    </button>
                  ))}</div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="sw-panel overflow-x-auto"><table className="owner-table w-full min-w-[640px]"><thead><tr>{['Company', 'Service', 'Stage', 'Owner', 'Follow-up'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{shown.map((l) => <tr key={l.id}><td><button type="button" className="text-left font-bold underline-offset-2 hover:underline" onClick={() => setSelected(l.id)}>{l.company || l.name || l.email}</button></td><td>{l.service || '—'}</td><td><Chip tone={l.leadStage === 'won' ? 'green' : l.leadStage === 'lost' ? 'red' : 'amber'}>{stageName[l.leadStage]}</Chip></td><td>{nameOf(l.assignedTo)}</td><td>{l.followUpAt ? short(l.followUpAt.slice(0, 10)) : '—'}</td></tr>)}</tbody></table>{!shown.length && <Nothing>No leads match these filters.</Nothing>}</div>
        )}
        {lead && (
          <aside className="sw-panel space-y-3 p-4" data-testid="lead-detail">
            <div><h2 className="text-[15px] font-bold text-navy">{lead.company || lead.name || lead.email}</h2><p className="text-[11.5px] text-[#6b7d8d]">{stageName[lead.leadStage]} · Owner {nameOf(lead.assignedTo)}</p></div>
            <dl className="space-y-1.5 text-[12px]">{[['Contact', lead.name], ['Email', lead.email], ['Phone', lead.phone], ['Service', lead.service], ['Size', lead.headcount], ['Country', lead.location], ['Source', source(lead.type)], ['Message', lead.message]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="grid grid-cols-[70px_1fr] gap-2"><dt className="text-[#6b7d8d]">{k}</dt><dd className="break-words font-bold text-navy">{v}</dd></div>)}</dl>
            <label className={label}>Stage<select className="sw-field mt-1" value={lead.leadStage} onChange={(e) => patch(lead.id, { leadStage: e.target.value as Stage })}>{STAGES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
            <label className={label}>Owner<select className="sw-field mt-1" value={lead.assignedTo ?? ''} onChange={(e) => patch(lead.id, { assignedTo: e.target.value || null })}><option value="">Unassigned</option>{team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label className={label}>Follow-up<input type="date" className="sw-field mt-1" value={lead.followUpAt?.slice(0, 10) ?? ''} onChange={(e) => patch(lead.id, { followUpAt: e.target.value ? `${e.target.value}T12:00:00.000Z` : null })} /></label>
            <div><p className={label}>Activity</p><ul className="mt-1 space-y-2">{activity.map((a, i) => <li key={i} className="rounded-lg bg-[#f3f5f7] p-2 text-[11.5px]">{a.body}<span className="block text-[10.5px] text-[#6b7d8d]">{stamp(a.createdAt)} · {a.author}</span></li>)}</ul></div>
            <form onSubmit={(e) => { e.preventDefault(); void api(`/admin/leads/${lead.id}/notes`, { body: note }).then(() => { setNote(''); void notes.refetch(); }).catch((x) => window.alert(x.message)); }}>
              <textarea aria-label="Add note" className="sw-field" placeholder="Add note" value={note} onChange={(e) => setNote(e.target.value)} /><button type="submit" className="sw-button mt-2" disabled={!note.trim()}>Save note</button>
            </form>
            <div className="flex gap-2 border-t border-[#edf0f2] pt-3"><button type="button" className="sw-button" onClick={() => patch(lead.id, { leadStage: 'lost' })}>Mark lost</button><button type="button" className="sw-button sw-button-primary flex-1" disabled={save.busy || lead.leadStage === 'won'} onClick={() => convert(lead)}>{lead.leadStage === 'won' ? 'Already won' : 'Convert to client'}</button></div>
          </aside>
        )}
      </div>
      {adding && (
        <Modal title="Add lead" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
            {([['name', 'Contact name'], ['email', 'Email'], ['company', 'Company'], ['service', 'Service']] as const).map(([k, n]) => <label key={k} className={label}>{n}<input className="sw-field mt-1" type={k === 'email' ? 'email' : 'text'} required={k !== 'service'} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} data-testid={`input-lead-${k}`} /></label>)}
            <button type="submit" className="sw-button sw-button-primary sm:col-span-2" disabled={create.isPending}>Save lead</button>
          </form>
        </Modal>
      )}
    </>
  );
}
