import { useState, type FormEvent, type ReactNode } from 'react';
import { useClerk, useUser } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Redirect, useLocation } from 'wouter';
import {
  getListAdminRecordsQueryKey, useAttachClientTicketFile, useCreateAdminRecord, useCreateClientTicketAttachmentUploadUrl,
  useCreateClientTicketReply, useListAdminRecords, useListClientPortalUsers, useResolveClientTicket,
  type AdminRecord, type ClientTicketAttachmentInputContentType,
} from '@workspace/api-client-react';
import { Logo } from '@/components/header';
import { usePageTitle } from '@/components/blocks';
import { EMAIL } from '@/data/site';
import { useSiteSettings } from '@/lib/site-settings';
import { cn } from '@/lib/utils';

interface Attachment { objectPath: string; name: string; size: number; uploadedAt: string }
interface Reply { body: string; author: string; createdAt: string; staff?: boolean }
interface Filing { due?: string; title?: string; status?: string }

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPT = '.pdf,.xls,.xlsx,.jpg,.jpeg,.png,.webp';
const NAV = [
  ['Dashboard', '/portal/client'], ['Tickets', '/portal/client/tickets'],
  ['Documents', '/portal/client/documents'], ['Users', '/portal/client/users'],
];
const statusLabel: Record<string, string> = { open: 'Open', in_progress: 'In progress', waiting_on_client: 'Waiting on you', resolved: 'Resolved', closed: 'Closed' };
const isDone = (ticket: AdminRecord) => ['resolved', 'closed'].includes(ticket.status);
const text = (value: unknown, fallback = '') => (typeof value === 'string' && value ? value : fallback);
const when = (value: string) => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const day = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const list = <T,>(value: unknown) => (Array.isArray(value) ? (value as T[]) : []);
const code = (ticket: AdminRecord) => `TCK-${String(ticket.id).padStart(4, '0')}`;
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join('').toUpperCase();
const shortDay = (value: string) => {
  const date = new Date(value);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(value).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return `Today ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  return days === 1 ? 'Yesterday' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
/** One line saying what happened last on a ticket. */
function activityLine(ticket: AdminRecord) {
  if (ticket.status === 'waiting_on_client') return 'Waiting for your reply or files';
  const last = list<Reply>(ticket.data.activity).at(-1);
  return last?.staff ? `Reply from ${last.author} · ${shortDay(last.createdAt)}` : `Opened ${shortDay(ticket.createdAt)}`;
}
const Avatar = ({ name, staff }: { name: string; staff?: boolean }) => <span aria-hidden="true" className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', staff ? 'bg-orange text-navy' : 'bg-navy text-white')}>{initials(name)}</span>;

function Status({ value }: { value: string }) {
  const tone = ['resolved', 'closed', 'Filed'].includes(value) ? 'sw-good' : value === 'waiting_on_client' ? 'sw-alert' : value === 'in_progress' ? 'sw-wait' : 'sw-live';
  return <span className={cn('sw-status', tone)} data-testid={`status-${value}`}>{statusLabel[value] ?? value}</span>;
}
const Empty = ({ children }: { children: ReactNode }) => <p className="px-4 py-8 text-center text-xs text-[#788794]">{children}</p>;
const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => <div><h1 className="text-[26px] font-bold tracking-[-.03em]">{children}</h1>{sub && <p className="mt-1 text-[13px] text-[#687b8a]">{sub}</p>}</div>;

function Files({ files }: { files: Attachment[] }) {
  return (
    <ul className="space-y-2">
      {files.map((file) => (
        <li key={file.objectPath} className="flex items-center gap-3 rounded-lg border border-[#e7ebed] p-3">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-mist text-[9px] font-bold uppercase text-navy">{file.name.split('.').pop()?.slice(0, 4)}</span>
          <span className="min-w-0 flex-1"><b className="block break-words text-xs">{file.name.replace(/\.[^.]+$/, '')}</b><small className="text-[10px] text-[#788794]">Shared {day(file.uploadedAt)} · {Math.max(1, Math.round(file.size / 1024))} KB</small></span>
          <a className="sw-button" href={`/api/storage${file.objectPath}`} download={file.name} data-testid={`link-download-${file.name}`}>Download</a>
        </li>
      ))}
    </ul>
  );
}

/** Uploads a file to private storage, then links it to the ticket. */
function useAttach() {
  const request = useCreateClientTicketAttachmentUploadUrl();
  const attach = useAttachClientTicketFile();
  return async (id: number, file: File) => {
    const meta = { name: file.name, size: file.size, contentType: file.type as ClientTicketAttachmentInputContentType };
    const { uploadURL, objectPath } = await request.mutateAsync({ id, data: meta });
    const uploaded = await fetch(uploadURL, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
    if (!uploaded.ok) throw new Error('Upload failed');
    await attach.mutateAsync({ id, data: { ...meta, objectPath } });
  };
}

function RaiseTicket({ clientIds, clients }: { clientIds: number[]; clients: AdminRecord[] }) {
  const [, go] = useLocation();
  const queryClient = useQueryClient();
  const create = useCreateAdminRecord();
  const attach = useAttach();
  const [form, setForm] = useState({ clientId: clientIds[0], category: 'EPF', priority: 'normal', subject: '', description: '' });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) return setError('Add a subject and a description.');
    if (file && file.size > MAX_BYTES) return setError('Files can be up to 20 MB.');
    setError('');
    setBusy(true);
    try {
      const ticket = await create.mutateAsync({ data: { kind: 'ticket', title: form.subject.trim(), clientId: form.clientId, data: { message: form.description.trim(), category: form.category, priority: form.priority } } });
      // The ticket exists now; a failed upload must not invite a second submission.
      if (file) await attach(ticket.id, file).catch(() => window.alert('Your ticket was raised, but the file did not upload. Add it from the ticket page.'));
      await queryClient.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: 'ticket' }) });
      go(`/portal/client/tickets/${ticket.id}`);
    } catch {
      setError('The ticket could not be submitted. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const label = 'block text-[11px] font-bold';
  return (
    <form id="raise" onSubmit={submit} className="sw-panel space-y-3 p-5">
      <h2 className="text-base font-bold">Raise a ticket</h2>
      {clientIds.length > 1 && <label className={label}>Company<select className="sw-field mt-1" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: Number(e.target.value) })} data-testid="select-ticket-company">{clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
      <label className={label}>Category<select className="sw-field mt-1" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} data-testid="select-ticket-category">{['EPF', 'ESI', 'Payroll', 'Labour Code', 'Other'].map((v) => <option key={v}>{v}</option>)}</select></label>
      <label className={label}>Priority<select className="sw-field mt-1" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} data-testid="select-ticket-priority"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
      <label className={label}>Subject<input className="sw-field mt-1" maxLength={240} placeholder="Short summary" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} data-testid="input-ticket-subject" /></label>
      <label className={label}>Description<textarea className="sw-field mt-1 min-h-24" maxLength={5000} placeholder="Describe the issue" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} data-testid="input-ticket-description" /></label>
      <label className="block cursor-pointer rounded-lg border border-dashed border-[#b8c4cd] p-4 text-center text-[11px] text-[#687b8a]" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0] ?? null); }}>
        {file ? <b className="break-all text-navy">{file.name}</b> : <>Drop files or <b className="text-rust underline">browse</b></>}<span className="block">PDF, Excel, images up to 20 MB</span>
        <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="input-ticket-file" />
      </label>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <button type="submit" className="btn btn-orange btn-sm w-full" disabled={busy} data-testid="button-submit-ticket">{busy ? 'Submitting…' : 'Submit ticket'}</button>
    </form>
  );
}

function TicketDetail({ ticket, manager }: { ticket: AdminRecord; manager: string }) {
  const queryClient = useQueryClient();
  const reply = useCreateClientTicketReply();
  const resolve = useResolveClientTicket();
  const attach = useAttach();
  const [body, setBody] = useState('');
  const [upload, setUpload] = useState<'idle' | 'busy' | 'error'>('idle');
  const refresh = () => queryClient.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: 'ticket' }) });
  const replies = list<Reply>(ticket.data.activity);
  const files = list<Attachment>(ticket.data.attachments);
  const addFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_BYTES) return setUpload('error');
    setUpload('busy');
    try { await attach(ticket.id, file); await refresh(); setUpload('idle'); } catch { setUpload('error'); }
  };
  const firstReply = replies.find((entry) => entry.staff)?.createdAt;
  const steps: [string, boolean, string | undefined][] = [
    ['Opened', true, ticket.createdAt],
    ['In progress', ticket.status !== 'open' || Boolean(firstReply), firstReply],
    ['Resolved', isDone(ticket), isDone(ticket) ? ticket.updatedAt : undefined],
    ['Closed', ticket.status === 'closed', ticket.status === 'closed' ? ticket.updatedAt : undefined],
  ];
  const openedBy = text(ticket.data.openedBy);
  const messages: (Reply & { files?: Attachment[] })[] = [
    { author: openedBy || 'Your company', createdAt: ticket.createdAt, body: text(ticket.data.message, 'No description was recorded.'), files },
    ...replies,
  ];
  return (
    <>
      <Link href="/portal/client/tickets" className="mb-4 inline-block text-xs font-bold text-rust" data-testid="link-all-tickets">← All tickets</Link>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          <div className="sw-panel p-5"><p className="text-[11px] text-[#788794]">{code(ticket)} · {text(ticket.data.category, 'Other')} · <span className="capitalize">{text(ticket.data.priority, 'normal')}</span> priority</p><h1 className="mt-1 text-xl font-bold">{ticket.title}</h1></div>
          {messages.map((entry, index) => (
            <div key={`${entry.createdAt}-${index}`} className={cn('sw-panel drop flex gap-3 p-5', entry.staff && 'bg-[#fffaf2]')} data-testid={`ticket-reply-${index}`}>
              <Avatar name={entry.author} staff={entry.staff} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap justify-between gap-2 text-xs"><b>{entry.author}{entry.staff && ' · Labour Code Advisor'}</b><time className="text-[#788794]">{shortDay(entry.createdAt)}</time></div>
                <p className="mt-2 whitespace-pre-wrap text-sm">{entry.body}</p>
                {entry.files && entry.files.length > 0 && <div className="mt-3"><Files files={entry.files} /></div>}
              </div>
            </div>
          ))}
          {!isDone(ticket) && (
            <form className="sw-panel p-4" onSubmit={(e) => { e.preventDefault(); reply.mutate({ id: ticket.id, data: { body: body.trim() } }, { onSuccess: () => { setBody(''); void refresh(); } }); }}>
              <textarea aria-label="Reply" className="sw-field min-h-24" maxLength={5000} placeholder="Write a reply…" value={body} onChange={(e) => setBody(e.target.value)} data-testid="input-reply" />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="sw-button cursor-pointer">{upload === 'busy' ? 'Uploading…' : 'Attach file'}<input type="file" className="sr-only" accept={ACCEPT} disabled={upload === 'busy'} onChange={(e) => { void addFile(e.target.files?.[0]); e.target.value = ''; }} data-testid="input-attach-file" /></label>
                <button type="submit" className="sw-button sw-button-primary" disabled={!body.trim() || reply.isPending} data-testid="button-send-reply">Send reply</button>
              </div>
              {(upload === 'error' || reply.isError) && <p role="alert" className="mt-2 text-xs text-red-700">{reply.isError ? 'The reply could not be sent.' : 'The file could not be added. Use a PDF, Excel file or image up to 20 MB.'}</p>}
            </form>
          )}
        </div>
        <aside className="sw-panel p-5">
          <h2 className="text-sm font-bold">Status</h2>
          <div className="mt-2"><Status value={ticket.status} /></div>
          <ul className="mt-4 space-y-3">{steps.map(([step, done, at]) => <li key={step} className="flex gap-3 text-xs"><span className={cn('mt-1 size-2.5 shrink-0 rounded-full border', done ? 'border-orange bg-orange' : 'border-[#b8c4cd]')} /><span><span className={cn('block', done ? 'font-bold' : 'text-[#788794]')}>{step}</span><small className="text-[#788794]">{done ? at && shortDay(at) : 'Pending'}</small></span></li>)}</ul>
          <p className="mt-4 border-t border-[#edf0f2] pt-3 text-[11px] text-[#687b8a]">Assigned to {manager || 'the Labour Code Advisor team'}{openedBy && <><br />Opened by {openedBy}</>}</p>
          {!isDone(ticket) && <button type="button" className="sw-button mt-4 w-full" disabled={resolve.isPending} onClick={() => resolve.mutate({ id: ticket.id }, { onSuccess: () => void refresh() })} data-testid="button-resolve">Mark as resolved</button>}
          {resolve.isError && <p role="alert" className="mt-2 text-xs text-red-700">The ticket could not be updated.</p>}
        </aside>
      </div>
    </>
  );
}

function TicketTable({ tickets }: { tickets: AdminRecord[] }) {
  if (!tickets.length) return <Empty>Nothing open right now. Raise a ticket whenever you need us.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead><tr className="border-b border-[#edf0f2] text-[10px] uppercase tracking-wide text-[#788794]">{['Ticket', 'Subject', 'Category', 'Status', 'Updated'].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
        <tbody>{tickets.map((ticket) => (
          <tr key={ticket.id} className="border-b border-[#edf0f2] transition-colors last:border-0 hover:bg-[#f5f1e9]">
            <td className="whitespace-nowrap px-4 py-3 text-[#687b8a]">{code(ticket)}</td>
            <td className="px-4 py-3"><Link href={`/portal/client/tickets/${ticket.id}`} className="font-bold" data-testid={`link-ticket-${ticket.id}`}>{ticket.title}</Link></td>
            <td className="px-4 py-3">{text(ticket.data.category, 'Other')}</td>
            <td className="px-4 py-3"><Status value={ticket.status} /></td>
            <td className="whitespace-nowrap px-4 py-3 text-[#687b8a]">{shortDay(ticket.updatedAt)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Users() {
  const users = useListClientPortalUsers();
  return (
    <>
      <Title sub="People with access to your company’s portal. Contact your relationship manager to add or remove someone.">Users</Title>
      <div className="sw-panel mt-5 divide-y divide-[#edf0f2]">
        {users.isLoading ? <Empty>Loading users…</Empty> : users.isError ? <Empty>Users could not be loaded.</Empty> : users.data?.map((person) => (
          <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3" data-testid={`row-user-${person.id}`}><span><b className="block text-[13px]">{person.name}{person.isCurrentUser && ' (you)'}</b><small className="text-[11px] text-[#788794]">{person.email}</small></span><span className={cn('sw-status', person.status === 'active' ? 'sw-good' : 'sw-wait')}>{person.status}</span></div>
        ))}
      </div>
    </>
  );
}

export default function ClientWorkspace() {
  const { phone } = useSiteSettings();
  const [path] = useLocation();
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const role = user?.publicMetadata.role;
  const allowed = role === 'client' || role === 'client_user';
  const enabled = Boolean(isSignedIn) && allowed;
  const ticketsQuery = useListAdminRecords({ kind: 'ticket' }, { query: { enabled, queryKey: getListAdminRecordsQueryKey({ kind: 'ticket' }) } });
  const clientsQuery = useListAdminRecords({ kind: 'client' }, { query: { enabled, queryKey: getListAdminRecordsQueryKey({ kind: 'client' }) } });
  usePageTitle('Client portal | Labour Code Advisor');

  if (!isLoaded) return <div role="status" className="grid min-h-[100dvh] place-items-center text-sm text-soft">Checking your secure session…</div>;
  if (!isSignedIn) return <Redirect to="/sign-in?role=client" />;
  if (!allowed) return <Redirect to="/portal/entry" />;

  const tickets = ticketsQuery.data ?? [];
  const clients = clientsQuery.data ?? [];
  const company = clients[0];
  const clientIds = clients.map((c) => c.id);
  const open = tickets.filter((t) => !isDone(t));
  const month = new Date().toISOString().slice(0, 7);
  const files = tickets.flatMap((t) => list<Attachment>(t.data.attachments)).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  const filings = list<Filing>(company?.data.compliance);
  const manager = text(company?.data.relationshipManager);
  const ticketId = Number(path.split('/')[4]);
  const section = NAV.slice(1).find(([, href]) => path.startsWith(href))?.[1] ?? '/portal/client';
  const name = user.fullName || user.primaryEmailAddress?.emailAddress || '';
  const failed = ticketsQuery.isError || clientsQuery.isError;
  const loading = ticketsQuery.isLoading || clientsQuery.isLoading;

  let page: ReactNode;
  if (section === '/portal/client/users') page = <Users />;
  else if (loading) page = <p role="status" className="sw-panel p-6 text-xs">Loading your workspace…</p>;
  else if (failed) page = <p role="alert" className="sw-panel p-6 text-xs">This view couldn’t load. <button type="button" className="font-bold underline" onClick={() => { void ticketsQuery.refetch(); void clientsQuery.refetch(); }}>Try again</button></p>;
  else if (!clients.length) page = <p className="sw-panel p-6 text-sm">Your account is not linked to a company yet. Contact {EMAIL}.</p>;
  else if (ticketId) {
    const ticket = tickets.find((t) => t.id === ticketId);
    page = ticket ? <TicketDetail key={ticket.id} ticket={ticket} manager={manager} /> : <p className="sw-panel p-6 text-sm">Ticket not found. <Link href="/portal/client/tickets" className="font-bold underline">All tickets</Link></p>;
  } else if (section === '/portal/client/tickets') {
    const resolved = tickets.filter(isDone);
    const average = resolved.length ? `${(resolved.reduce((sum, t) => sum + (Date.parse(t.updatedAt) - Date.parse(t.createdAt)), 0) / resolved.length / 86_400_000).toFixed(1)} days` : '—';
    page = (
      <>
        <Title sub={manager ? `Your relationship manager: ${manager} · replies within 1 business day` : undefined}>Support tickets</Title>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[['Open', open.length], ['Waiting on you', tickets.filter((t) => t.status === 'waiting_on_client').length], ['Resolved this month', tickets.filter((t) => isDone(t) && t.updatedAt.startsWith(month)).length], ['Avg. resolution', average]].map(([l, v]) => <div key={l} className="sw-panel p-4"><p className="text-[11px] text-[#687b8a]">{l}</p><p className="mt-1 font-display text-2xl font-bold">{v}</p></div>)}
        </div>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]"><div className="sw-panel min-w-0"><TicketTable tickets={tickets} /></div><RaiseTicket clientIds={clientIds} clients={clients} /></div>
      </>
    );
  } else if (section === '/portal/client/documents') {
    page = (
      <>
        <Title sub="Reports and files attached to your company’s tickets.">Documents</Title>
        <div className="sw-panel mt-5 p-4">{files.length ? <Files files={files} /> : <Empty>No documents yet. Attach a file to a ticket and it appears here.</Empty>}</div>
      </>
    );
  } else {
    const filed = filings.filter((f) => f.status === 'Filed').length;
    page = (
      <>
        <div className="flex flex-wrap items-end justify-between gap-3"><Title sub={`${new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} compliance overview · ${company.title}`}>Welcome back, {name}</Title><Link href="/portal/client/tickets" className="btn btn-orange btn-sm" data-testid="link-raise-ticket">+ Raise a ticket</Link></div>
        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <section className="rounded-xl bg-navy p-6 text-white">
            <p className="text-xs font-bold text-orange">This month’s compliance</p>
            {filings.length ? (
              <><p className="mt-1 font-display text-4xl font-bold">{filed} / {filings.length}</p><p className="text-xs text-ice">filings completed · {filings.length - filed} pending</p>
                <div className="mt-3 h-1.5 rounded-full bg-white/15"><div className="h-full rounded-full bg-orange" style={{ width: `${(filed / filings.length) * 100}%` }} /></div>
                <ul className="mt-4 space-y-2">{filings.map((f, i) => <li key={i} className="flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2 text-xs"><b className="w-14">{f.due}</b><span className="flex-1">{f.title}</span><span className={cn('sw-status', f.status === 'Filed' ? 'sw-good' : f.status === 'In progress' ? 'sw-wait' : 'sw-alert')}>{f.status}</span></li>)}</ul></>
            ) : <p className="mt-2 text-sm text-ice">Your filing status has not been published here yet.</p>}
          </section>
          <section className="sw-panel p-5">
            <p className="text-[11px] text-[#788794]">Your relationship manager</p>
            <div className="mt-2 flex items-center gap-3"><Avatar name={manager || 'Labour Code'} staff /><p className="text-sm font-bold">{manager || 'Labour Code Advisor team'}{manager && <span className="block text-[11px] font-normal text-[#788794]">Replies within 1 business day</span>}</p></div>
            <p className="mt-1 break-all text-xs">{text(company.data.relationshipManagerEmail, EMAIL)}<br />{text(company.data.relationshipManagerPhone, phone)}</p>
            <Link href="/contact" className="sw-button mt-3 w-full" data-testid="link-book-call">Book a call</Link>
          </section>
        </div>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <section className="sw-panel"><div className="flex justify-between px-5 pt-4"><h2 className="text-sm font-bold">Open tickets</h2><Link href="/portal/client/tickets" className="text-xs font-bold text-rust">View all</Link></div>{open.length ? <ul className="mt-2 divide-y divide-[#edf0f2]">{open.slice(0, 4).map((t) => <li key={t.id}><Link href={`/portal/client/tickets/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[#f5f1e9]" data-testid={`link-ticket-${t.id}`}><span className="min-w-0"><b className="block text-[13px]">{t.title}</b><small className="text-[11px] text-[#788794]">{code(t)} · {activityLine(t)}</small></span><Status value={t.status} /></Link></li>)}</ul> : <TicketTable tickets={[]} />}</section>
          <section className="sw-panel p-4"><div className="mb-3 flex justify-between"><h2 className="text-sm font-bold">Latest reports &amp; documents</h2><Link href="/portal/client/documents" className="text-xs font-bold text-rust">All documents</Link></div>{files.length ? <Files files={files.slice(0, 4)} /> : <Empty>No documents yet.</Empty>}</section>
        </div>
      </>
    );
  }

  return (
    <div className="staff-shell" data-testid="client-workspace">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link href="/portal/client" data-testid="link-client-home"><Logo /></Link>
          <nav aria-label="Client portal" className="flex flex-1 gap-1 overflow-x-auto">
            {NAV.map(([label, href]) => <Link key={href} href={href} aria-current={section === href ? 'page' : undefined} className={cn('rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors hover:bg-cream', section === href && 'bg-cream font-bold')} data-testid={`link-client-${label.toLowerCase()}`}>{label}</Link>)}
          </nav>
          <div className="flex items-center gap-3"><Avatar name={name} /><span className="text-[11px]"><b className="block">{name}</b><span className="text-[#788794]">{company?.title}</span></span><button type="button" className="sw-button" onClick={() => void signOut({ redirectUrl: import.meta.env.BASE_URL })} data-testid="button-log-out">Log out</button></div>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 py-7">{page}</main>
    </div>
  );
}
