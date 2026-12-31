import { Fragment, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListAdminRecordsQueryKey, getListAdminUsersQueryKey, useInviteAdminUser, useListAdminAuditLog, useListAdminRecords, useListAdminUsers, useUpdateAdminUserRole,
} from '@workspace/api-client-react';
import { cn } from '@/lib/utils';
import { stamp, useSave } from '../staff/data';
import { Chip, Nothing, Pill, Title } from '../staff/ui';
import { Modal, downloadCsv, label, roleLabels } from './common';

const STAFF_ROLES = ['super_admin', 'manager', 'executive', 'content_editor'];
/** Mirrors the permissions the server enforces. */
const MATRIX = [
  ['Leads', 'Full', 'Full', 'Own', '–', '–'], ['Clients', 'Full', 'Full', 'Own', '–', 'Own'], ['Tickets', 'Full', 'Full', 'Own', '–', 'Own'],
  ['Tasks', 'Full', 'Full', 'Own', '–', '–'], ['Attendance & time', 'Full', 'Full', 'Own', 'Own', '–'], ['Website CMS', 'Full', 'View', '–', 'Full', '–'],
  ['Agreements, users & audit log', 'Full', '–', '–', '–', '–'],
];

export function Users() {
  const query = useListAdminUsers();
  const clients = useListAdminRecords({ kind: 'client' }).data ?? [];
  const client = useQueryClient();
  const invite = useInviteAdminUser();
  const update = useUpdateAdminUserRole();
  const [tab, setTab] = useState<'staff' | 'client'>('staff');
  const [inviting, setInviting] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'executive', clientId: '' });
  const [edit, setEdit] = useState<{ id: string; email: string; role: string; clients: string[] } | null>(null);
  const users = query.data ?? [];
  const staff = users.filter((u) => STAFF_ROLES.includes(u.role));
  const clientUsers = users.filter((u) => !STAFF_ROLES.includes(u.role));
  const shown = tab === 'staff' ? staff : clientUsers;
  const refresh = () => client.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });

  const send = (event: FormEvent) => {
    event.preventDefault();
    invite.mutate({ data: { email: form.email, role: form.role as 'executive', ...(form.role === 'client_user' ? { assignedClientIds: [form.clientId] } : {}) } }, {
      onSuccess: ({ message }) => { window.alert(message); setInviting(false); setForm({ ...form, email: '' }); void refresh(); }, onError: () => window.alert('The invitation could not be created.'),
    });
  };
  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ id: edit!.id, data: { role: edit!.role as 'executive', assignedClientIds: edit!.clients } }, {
      onSuccess: () => { setEdit(null); void refresh(); }, onError: () => window.alert('The change was refused. Client users need a client, and one Super Admin must remain.'),
    });
  };

  return (
    <>
      <Title title="Users & roles" sub="Who can sign in, and what they can do"><button type="button" className="sw-button sw-button-primary" onClick={() => setInviting(true)} data-testid="button-invite">+ Invite user</button></Title>
      <div className="mb-3 flex gap-2"><Pill active={tab === 'staff'} onClick={() => setTab('staff')}>Staff users ({staff.length})</Pill><Pill active={tab === 'client'} onClick={() => setTab('client')}>Client users ({clientUsers.length})</Pill></div>
      <div className="sw-panel overflow-x-auto">
        {query.isLoading ? <p role="status" className="p-5 text-sm">Loading users…</p> : (
          <table className="owner-table w-full min-w-[680px]"><thead><tr>{['Name', 'Role', 'Clients', '2FA', 'Last sign-in', 'Status', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{shown.map((u) => <tr key={u.id}>
              <td><b>{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.email}</b><span className="block text-[11px] text-[#6b7d8d]">{u.email}</span></td>
              <td><Chip tone={u.role === 'super_admin' ? 'amber' : 'grey'}>{roleLabels[u.role]}</Chip></td>
              <td>{u.role === 'client_user' ? u.assignedClientIds.map((id) => clients.find((c) => String(c.id) === id)?.title ?? id).join(', ') || '—' : u.role === 'super_admin' || u.role === 'manager' ? 'All' : 'Assigned work'}</td>
              <td>{u.role === 'super_admin' ? 'Authenticator' : STAFF_ROLES.includes(u.role) ? 'Email code' : 'Optional'}</td>
              <td>{u.lastSignInAt ? stamp(u.lastSignInAt) : 'Never'}</td>
              <td><Chip tone={u.status === 'active' ? 'green' : 'amber'}>{u.status}</Chip></td>
              <td>{!u.invitationId && <button type="button" className="sw-button" onClick={() => setEdit({ id: u.id, email: u.email, role: u.role, clients: u.assignedClientIds })}>Edit</button>}</td>
            </tr>)}</tbody></table>
        )}
      </div>
      <h2 className="mb-1 mt-6 text-[15px] font-bold text-navy">Role permissions</h2>
      <p className="mb-2 text-[11.5px] text-[#6b7d8d]">Full = create, edit, delete · View = read only · Own = assigned records only</p>
      <div className="sw-panel overflow-x-auto"><table className="owner-table w-full min-w-[640px]"><thead><tr>{['Module', 'Super Admin', 'Manager', 'Executive', 'Content Editor', 'Client user'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{MATRIX.map(([module, ...levels]) => <tr key={module}><td className="font-bold">{module}</td>{levels.map((l, i) => <td key={i}>{l === '–' ? l : <Chip tone={l === 'Full' ? 'green' : 'grey'}>{l}</Chip>}</td>)}</tr>)}</tbody></table></div>
      {inviting && (
        <Modal title="Invite a user" onClose={() => setInviting(false)}>
          <form onSubmit={send} className="grid gap-3">
            <label className={label}>Work email<input type="email" required className="sw-field mt-1" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className={label}>Role<select className="sw-field mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{['manager', 'executive', 'content_editor', 'client_user'].map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></label>
            {form.role === 'client_user' && <label className={label}>Client<select required className="sw-field mt-1" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}><option value="">Select client</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
            <p className="text-[11.5px] text-[#6b7d8d]">The user sets a new password from the one-time invitation link.</p>
            <button type="submit" className="sw-button sw-button-primary" disabled={invite.isPending}>Send invitation</button>
          </form>
        </Modal>
      )}
      {edit && (
        <Modal title={`Edit ${edit.email}`} onClose={() => setEdit(null)}>
          <form onSubmit={saveEdit} className="grid gap-3">
            <label className={label}>Role<select className="sw-field mt-1" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{[...STAFF_ROLES, 'client_user', 'unassigned'].map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></label>
            {edit.role === 'client_user' && <label className={label}>Clients<select multiple className="sw-field mt-1 min-h-32" value={edit.clients} onChange={(e) => setEdit({ ...edit, clients: Array.from(e.target.selectedOptions, (o) => o.value) })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
            <button type="submit" className="sw-button sw-button-primary" disabled={update.isPending}>Save</button>
          </form>
        </Modal>
      )}
    </>
  );
}

const TEMPLATES = {
  agreement: { name: 'Agreement link', to: 'Clients', subject: 'Approve your client agreement – order {order}', message: 'Dear {client name},\n\nThank you for choosing Labour Code Advisor. Please read the client agreement for {package}. We can start work and open your client login as soon as it is approved.\n\nYou can approve it online, or print, sign and upload it on the same page.', button: 'Review the agreement' },
  password: { name: 'Password link', to: 'Clients', subject: 'Set your password for the client portal', message: 'Dear {client name},\n\nWe have received your approved agreement. Set your password now to open the client portal, where you can follow filings, raise tickets and share documents.', button: 'Set my password' },
};
const SAMPLE: Record<string, string> = { '{client name}': 'K. Yamamoto', '{order}': 'LCA-2026-0148', '{package}': 'Payroll outsourcing' };
const fill = (value: string) => value.replace(/\{(client name|order|package)\}/g, (token) => SAMPLE[token]);
type Draft = { subject: string; message: string; button: string };

export function EmailTemplates() {
  const query = useListAdminRecords({ kind: 'email_template' });
  const save = useSave();
  const client = useQueryClient();
  const [key, setKey] = useState<keyof typeof TEMPLATES>('agreement');
  const [drafts, setDrafts] = useState<Partial<Record<string, Draft>>>({});
  const [saved, setSaved] = useState(false);
  const record = query.data?.find((r) => r.title === key);
  const base = TEMPLATES[key];
  const value: Draft = drafts[key] ?? { subject: String(record?.data.subject ?? base.subject), message: String(record?.data.message ?? base.message), button: String(record?.data.button ?? base.button) };
  const change = (changes: Partial<Draft>) => { setSaved(false); setDrafts({ ...drafts, [key]: { ...value, ...changes } }); };
  const store = () => {
    const done = () => { setSaved(true); void client.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: 'email_template' }) }); };
    if (record) save.patch(record, { data: value }, done);
    else save.add({ kind: 'email_template', title: key, status: 'active', data: value }, done);
  };
  if (query.isLoading) return <p role="status" className="sw-panel p-6 text-sm">Loading templates…</p>;
  return (
    <>
      <Title title="Email templates" sub="Wording of the emails clients receive. Nothing is sent until an email account is connected.">
        {saved && <span role="status" className="text-[12px] font-bold text-[#1f7a45]">Saved</span>}
        <button type="button" className="sw-button sw-button-primary" disabled={save.busy} onClick={store} data-testid="button-save-template">Save template</button>
      </Title>
      <div className="grid items-start gap-4 xl:grid-cols-[200px_1fr_1fr]">
        <ul className="sw-panel">{Object.entries(TEMPLATES).map(([k, t]) => <li key={k}><button type="button" onClick={() => { setKey(k as keyof typeof TEMPLATES); setSaved(false); }} className={cn('w-full border-l-[3px] px-4 py-3 text-left text-[12.5px] font-bold text-navy', key === k ? 'border-orange bg-[#fdf1e2]' : 'border-transparent')}>{t.name}<span className="block text-[11px] font-normal text-[#6b7d8d]">To: {t.to}</span></button></li>)}</ul>
        <section className="sw-panel space-y-3 p-4">
          <label className={label}>Subject<input className="sw-field mt-1" value={value.subject} onChange={(e) => change({ subject: e.target.value })} data-testid="input-template-subject" /></label>
          <label className={label}>Message<textarea className="sw-field mt-1 min-h-56" value={value.message} onChange={(e) => change({ message: e.target.value })} /></label>
          <label className={label}>Button text<input className="sw-field mt-1" value={value.button} onChange={(e) => change({ button: e.target.value })} /></label>
          <div><p className={label}>Add a detail that fills in by itself</p><div className="mt-1 flex flex-wrap gap-2">{Object.keys(SAMPLE).map((token) => <button key={token} type="button" className="sw-button" onClick={() => change({ message: `${value.message} ${token}` })}>+ {token.slice(1, -1)}</button>)}</div></div>
          <button type="button" className="text-[12px] font-bold text-rust underline" onClick={() => change({ subject: base.subject, message: base.message, button: base.button })}>Restore the original text</button>
        </section>
        <section className="sw-panel p-4"><p className="text-[11px] text-[#6b7d8d]">Preview with sample details</p><p className="mt-2 text-[12.5px] font-bold text-navy">{fill(value.subject)}</p>
          <div className="mt-3 rounded-xl border border-[#edf0f2] p-4 text-[12.5px] leading-relaxed"><b>Labour Code <span className="text-orange">Advisor</span></b><p className="mt-3 whitespace-pre-wrap">{fill(value.message)}</p><span className="mt-4 inline-block rounded-lg bg-orange px-4 py-2 font-bold text-navy">{value.button}</span></div>
        </section>
      </div>
    </>
  );
}

const AREAS: Record<string, string> = { lead: 'Leads', ticket: 'Tickets', task: 'Tasks', client: 'Clients', agreement: 'Agreements', time_entry: 'Time', attendance: 'Time', leave_request: 'Time', attendance_correction: 'Time', cms_page: 'Website', cms_menu: 'Website', library_entry: 'Website', library_filter: 'Website', redirect: 'Website', email_template: 'Settings', user: 'Users', auth_session: 'Sign-in', site_settings: 'Settings' };
const VERBS: Record<string, string> = { created: 'Created', updated: 'Updated', deleted: 'Deleted', published: 'Published', replied: 'Replied on', resolved: 'Resolved', invited: 'Invited', role_changed: 'Changed the role of', attachment_added: 'Attached a file to', note_added: 'Added a note to', payment_confirmed: 'Confirmed payment for', signed_in: 'Signed in', agreement_link_sent: 'Sent the agreement link for' };
const NOUNS: Record<string, string> = { lead: 'lead', ticket: 'ticket', task: 'task', client: 'client', agreement: 'order', time_entry: 'time entry', attendance: 'attendance', leave_request: 'leave request', attendance_correction: 'attendance correction', cms_page: 'page', cms_menu: 'menu', library_entry: 'library entry', library_filter: 'library filter', user: 'user', redirect: 'redirect', email_template: 'email template', auth_session: '', site_settings: 'website appearance' };

export function Audit() {
  const query = useListAdminAuditLog({ limit: 100 });
  const users = useListAdminUsers().data ?? [];
  const [search, setSearch] = useState('');
  const [person, setPerson] = useState('');
  const [area, setArea] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const nameOf = (id: string) => { const u = users.find((x) => x.id === id); return u ? [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email : 'Former user'; };
  const rows = (query.data ?? []).map((e) => ({
    ...e, who: nameOf(e.actorUserId), area: AREAS[e.resourceType] ?? e.resourceType,
    what: e.action === 'signed_in' ? 'Signed in' : `${VERBS[e.action] ?? e.action.replaceAll('_', ' ')} ${NOUNS[e.resourceType] ?? e.resourceType.replaceAll('_', ' ')}${e.resourceId && /^\d+$/.test(e.resourceId) ? ` #${e.resourceId}` : ''}`,
  }));
  const shown = rows.filter((r) => (!person || r.who === person) && (!area || r.area === area) && `${r.what} ${r.who} ${JSON.stringify(r.details)}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <Title title="Audit log" sub="A read-only record of who changed what"><button type="button" className="sw-button" onClick={() => downloadCsv('audit-log.csv', [['When', 'Who', 'Role', 'What happened', 'Area'], ...shown.map((r) => [new Date(r.createdAt).toLocaleString('en-IN'), r.who, roleLabels[r.actorRole] ?? r.actorRole, r.what, r.area])])}>Export to Excel</button></Title>
      <div className="mb-3 flex flex-wrap gap-2">
        <input aria-label="Search" className="sw-field !w-64" placeholder="Search client, ticket, page or order" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Person" className="sw-field !w-auto" value={person} onChange={(e) => setPerson(e.target.value)}><option value="">Everyone</option>{[...new Set(rows.map((r) => r.who))].map((v) => <option key={v}>{v}</option>)}</select>
        <select aria-label="Area" className="sw-field !w-auto" value={area} onChange={(e) => setArea(e.target.value)}><option value="">All areas</option>{[...new Set(rows.map((r) => r.area))].map((v) => <option key={v}>{v}</option>)}</select>
        <button type="button" className="sw-button" onClick={() => { setSearch(''); setPerson(''); setArea(''); }}>Clear</button>
      </div>
      <div className="sw-panel overflow-x-auto">
        <table className="owner-table w-full min-w-[640px]"><thead><tr>{['When', 'Who', 'What happened', 'Area', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((r) => <Fragment key={r.id}>
            <tr><td className="whitespace-nowrap">{stamp(r.createdAt)}</td><td><b>{r.who}</b><span className="block text-[11px] text-[#6b7d8d]">{roleLabels[r.actorRole] ?? r.actorRole}</span></td><td>{r.what}</td><td><Chip>{r.area}</Chip></td><td><button type="button" className="sw-button !min-h-7" aria-expanded={open === r.id} aria-label={`Details of ${r.what}`} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? '−' : '+'}</button></td></tr>
            {open === r.id && <tr><td colSpan={5} className="bg-[#fdf6ea] text-[11.5px]">{Object.entries(r.details).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${Array.isArray(v) ? v.join(', ') : String(v)}`).join(' · ') || 'No further details.'}</td></tr>}
          </Fragment>)}</tbody></table>
        {!shown.length && <Nothing>{query.isLoading ? 'Loading…' : 'No entries match.'}</Nothing>}
      </div>
      <p className="mt-2 text-[11.5px] text-[#6b7d8d]">{shown.length} entries shown, from the latest 100. Passwords and codes are never saved here.</p>
    </>
  );
}
