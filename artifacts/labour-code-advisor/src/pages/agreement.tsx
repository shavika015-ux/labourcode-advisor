import { useEffect, useState, type FormEvent } from 'react';
import { Link, useRoute, useSearch } from 'wouter';
import { BrandLogo } from '@/components/auth-layout';
import { MailPreview, Stepper, orderApi, rupees, type PreviewMail } from '@/components/order';
import { usePageTitle } from '@/components/blocks';
import { messageOf } from '@/lib/auth';
import { cn } from '@/lib/utils';

interface Order {
  orderNo: string; service: string; packageName: string; company: string; name: string; designation: string; email: string;
  price: number; total: number; date: string; status: string; approvedBy?: string; approvedDesignation?: string;
  needsTeam?: boolean; preview?: PreviewMail;
}

/** Bracketed text is for Labour Code Advisor to supply. It is never filled in by guesswork. */
const CLAUSES = (o: Order): [string, string][] => [
  ['Services', 'Labour Code Advisor will provide the services in the package named above. [SCOPE – from Labour Code Advisor]'],
  ['Fees and payment', `The fee is ${rupees(o.price)} plus GST for [PERIOD]. [PAYMENT TERMS]`],
  ['Client responsibilities', 'The client will share correct records and approvals on time. [DETAILS]'],
  ['Confidentiality and data', 'Both parties keep shared information confidential and handle personal data under the DPDP Act, 2023. [DETAILS]'],
  ['Term and termination', 'This agreement starts on the approval date and runs for [TERM]. Either party may end it with [NOTICE PERIOD] notice.'],
  ['Liability and disputes', '[LIABILITY LIMIT] [GOVERNING LAW AND COURTS]'],
];
const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14px] font-normal text-navy';

export default function AgreementPage() {
  usePageTitle('Client agreement');
  const token = useRoute('/agreement/:token')[1]?.token ?? '';
  const paid = new URLSearchParams(useSearch()).get('paid');
  const path = `/agreement/${encodeURIComponent(token)}`;
  const [order, setOrder] = useState<Order | null>(null);
  const [tab, setTab] = useState<'online' | 'upload'>('online');
  const [who, setWho] = useState({ name: '', designation: '' });
  const [file, setFile] = useState<File | null>(null);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    orderApi<Order>(path).then((o) => { setOrder(o); setWho({ name: o.name, designation: o.designation }); }).catch((e) => setError(messageOf(e)));
  }, [path]);

  async function run(action: () => Promise<Order | { preview?: PreviewMail }>) {
    setBusy(true);
    setError('');
    try {
      const result = await action();
      setOrder((current) => ({ ...current!, ...result }));
    } catch (caught) {
      setError(messageOf(caught));
    }
    setBusy(false);
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      if (tab === 'online') return orderApi<Order>(`${path}/approve`, { ...who, agree });
      if (!file || file.size > 10 * 1024 * 1024) throw new Error('Choose a PDF, JPG or PNG up to 10 MB.');
      const { uploadURL, objectPath } = await orderApi<{ uploadURL: string; objectPath: string }>(`${path}/upload-url`, { size: file.size, contentType: file.type });
      const uploaded = await fetch(uploadURL, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
      if (!uploaded.ok) throw new Error('The upload did not finish. Please try again.');
      return orderApi<Order>(`${path}/signed-copy`, { objectPath, agree });
    });
  };

  const approved = order && ['approved', 'signed'].includes(order.status);
  const alert = error && <p role="alert" className="mt-3 rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-[12.5px] font-semibold text-[#a11d1d]">{error}</p>;

  return (
    <div className="min-h-[100dvh] bg-mist">
      <header className="border-b-2 border-orange bg-white print:hidden">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/"><BrandLogo /></Link>
          <p className="text-[12.5px] text-soft">Need a change? <Link href="/contact" className="font-bold text-rust underline">Talk to us before approving</Link></p>
        </div>
      </header>
      <div className="wrap py-8">
        {!order ? <div className="rounded-2xl bg-white p-6 text-sm">{error || 'Opening your agreement…'}</div> : (
          <>
            <div className="print:hidden"><Stepper current={approved ? 3 : 2} /></div>
            {paid && !approved && <p role="status" className="mb-5 rounded-xl bg-[#e6f2e9] px-4 py-3 text-[13px] font-semibold text-[#267044] print:hidden" data-testid="status-paid">✓ Payment of {rupees(order.total)} successful (test, no money taken). Reference {paid}. Your agreement is ready below.</p>}
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <article className="rounded-2xl border border-line bg-white p-7 print:border-0">
                <h1 className="font-display text-[26px] font-bold text-navy">Client service agreement</h1>
                <p className="mt-1 text-[13px] text-soft">Order {order.orderNo} · {new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <dl className="mt-5 grid gap-4 rounded-xl bg-mist p-4 text-[13px] sm:grid-cols-2">
                  {[['Client', order.company], ['Service provider', '[LCA LEGAL ENTITY NAME]'], ['Package', `${order.service} – ${order.packageName}`], ['Total', `${rupees(order.total)} incl. GST`]].map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="font-bold text-navy">{v}</dd></div>)}
                </dl>
                <ol className="mt-5 list-decimal space-y-3 pl-5 text-[13.5px] leading-relaxed text-body">{CLAUSES(order).map(([title, body]) => <li key={title}><b className="text-navy">{title}.</b> {body}</li>)}</ol>
                <div className="mt-10 grid gap-8 text-[12px] text-soft sm:grid-cols-2">
                  <p className="border-t border-navy/30 pt-2">{order.status === 'approved' && <b className="block text-navy">Approved online by {order.approvedBy}, {order.approvedDesignation}</b>}{order.status === 'signed' && <b className="block text-navy">Signed copy uploaded</b>}For the client: name, signature, stamp, date</p>
                  <p className="border-t border-navy/30 pt-2">For Labour Code Advisor</p>
                </div>
              </article>
              <aside className="rounded-2xl border border-line bg-white p-6 print:hidden">
                {approved ? (
                  <>
                    <span className="flex size-12 items-center justify-center rounded-full bg-[#e6f2e9] text-xl font-bold text-[#267044]">✓</span>
                    <h2 className="mt-3 font-display text-[20px] font-bold text-navy" data-testid="text-approved">Agreement approved</h2>
                    <p className="mt-2 text-[13px] text-body">{order.needsTeam ? 'This email already belongs to a team account, so our team will set up your client login. Please contact us.' : <>We have emailed <b>{order.email}</b> a link to set your password. You can log in after that.</>}</p>
                    {order.preview?.link && <Link href={order.preview.link} className="btn btn-orange btn-sm mt-4 w-full" data-testid="link-set-password">Set my password</Link>}
                    {order.preview ? <MailPreview mail={order.preview} label="See the password email" />
                      : !order.needsTeam && <button type="button" className="btn btn-navy btn-sm mt-4 w-full" disabled={busy} onClick={() => void run(() => orderApi(`${path}/password-email`, {}))}>Send the password email again</button>}
                    <button type="button" className="btn btn-sm mt-3 w-full border border-line" onClick={() => window.print()}>Print a copy</button>
                    {alert}
                  </>
                ) : order.status !== 'awaiting' ? <p className="text-[13px]">This agreement is not ready to approve yet. Please contact our team.</p> : (
                  <form onSubmit={submit}>
                    <h2 className="font-display text-[18px] font-bold text-navy">Approve this agreement</h2>
                    <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-mist p-1">
                      {([['online', 'Approve online'], ['upload', 'Print and upload']] as const).map(([value, name]) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => { setTab(value); setError(''); }} className={cn('rounded-lg py-2 text-[12px] font-bold', tab === value ? 'bg-white text-navy shadow-sm' : 'text-soft')}>{name}</button>)}
                    </div>
                    {tab === 'online' ? (
                      <>
                        {([['name', 'Your full name'], ['designation', 'Designation']] as const).map(([key, name]) => <label key={key} className="mt-4 block text-[12px] font-bold text-navy">{name}<input className={input} required maxLength={100} value={who[key]} onChange={(e) => setWho({ ...who, [key]: e.target.value })} data-testid={`input-approve-${key}`} /></label>)}
                      </>
                    ) : (
                      <div className="mt-4 space-y-3 text-[13px] text-body">
                        <p><b className="block text-navy">1. Print the agreement</b></p>
                        <button type="button" className="btn btn-sm w-full border border-line" onClick={() => window.print()}>Print or save as PDF</button>
                        <p><b className="block text-navy">2. Sign it</b>Sign and stamp it, then scan it or take clear photos.</p>
                        <label className="block"><b className="block text-navy">3. Upload the signed copy</b><input type="file" required accept=".pdf,.jpg,.jpeg,.png" className="mt-2 w-full text-[12px]" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="input-signed-copy" />PDF, JPG or PNG, up to 10 MB</label>
                      </div>
                    )}
                    <label className="mt-4 flex items-start gap-2 text-[12.5px] text-body"><input type="checkbox" required className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} data-testid="checkbox-approve" />I have read the agreement and I am authorised to accept it for {order.company}.</label>
                    {alert}
                    <button type="submit" className="btn btn-orange btn-sm mt-4 w-full" disabled={busy} data-testid="button-approve-agreement">{busy ? 'Please wait…' : tab === 'online' ? 'Approve agreement' : 'Submit signed copy'}</button>
                    <p className="mt-3 text-[11.5px] text-soft">We record your name, the date and time, and keep a copy for both sides.</p>
                  </form>
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
