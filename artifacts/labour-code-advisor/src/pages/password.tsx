import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearch } from 'wouter';
import { ClientLayout } from '@/components/auth-layout';
import { usePageTitle } from '@/components/blocks';
import { authApi, messageOf } from '@/lib/auth';
import { cn } from '@/lib/utils';

const input = 'w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[14px] text-navy';
const label = 'mb-1.5 block text-[12px] font-bold text-navy';
const link = 'font-semibold text-rust underline underline-offset-4';
const alertClass = 'mt-3 rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-[12.5px] font-semibold text-[#a11d1d]';

export function ForgotPasswordPage() {
  usePageTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<{ previewLink?: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setSent(await authApi('forgot', { email }));
    } catch (caught) {
      setError(messageOf(caught));
    }
    setBusy(false);
  }

  return (
    <ClientLayout title="Reset your password." text="Enter your work email and we will send you a link to choose a new password.">
      <h2 className="font-display text-[27px] font-bold text-navy">Forgot your password?</h2>
      {sent ? (
        <p role="status" className="mt-4 text-[14px] leading-relaxed text-body">If that email has a login, we have sent a reset link to it. The link works for 30 minutes.</p>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <label className={label} htmlFor="email">Work email</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={input} />
          {error && <p role="alert" className={alertClass}>{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-navy mt-4 w-full disabled:opacity-60">Send reset link</button>
        </form>
      )}
      <p className="mt-5 text-center text-[12px] text-soft">Back to <Link href="/sign-in?role=client" className={link}>Client login</Link> or <Link href="/sign-in?role=staff" className={link}>Staff login</Link></p>
      {sent?.previewLink && (
        <div className="mt-5 rounded-xl border border-dashed border-orange bg-cream p-3 text-center text-[12px] text-navy">
          Preview only, email is not set up yet.<br /><Link href={sent.previewLink} className={link}>Open the reset link</Link>
        </div>
      )}
    </ClientLayout>
  );
}

export function ResetPasswordPage() {
  usePageTitle('Set your password');
  const token = new URLSearchParams(useSearch()).get('token') ?? '';
  const [email, setEmail] = useState('');
  const [setup, setSetup] = useState(false);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'expired' | 'done'>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    authApi<{ email: string; setup?: boolean }>(`reset/${encodeURIComponent(token || 'none')}`)
      .then((result) => { setEmail(result.email); setSetup(Boolean(result.setup)); setState('ready'); })
      .catch((caught) => { setError(messageOf(caught)); setState('expired'); });
  }, [token]);

  const rules: [string, boolean][] = [
    ['At least 12 characters', password.length >= 12],
    ['Capital and small letters', /[a-z]/.test(password) && /[A-Z]/.test(password)],
    ['At least one number', /\d/.test(password)],
    ['Both passwords match', password !== '' && password === again],
  ];
  const ok = rules.every(([, met]) => met);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authApi('reset', { token, password });
      setState('done');
    } catch (caught) {
      setError(messageOf(caught));
    }
    setBusy(false);
  }

  return (
    <ClientLayout title="One last step." text={setup ? 'Your agreement is approved. Set a password and your client portal is open.' : 'Set a password and your portal is open.'}>
      <h2 className="font-display text-[27px] font-bold text-navy">{state === 'done' ? 'Password saved' : 'Set your password'}</h2>
      {state === 'loading' && <p role="status" className="mt-4 text-soft">Checking your link…</p>}
      {state === 'expired' && <p role="alert" className={alertClass}>{error}</p>}
      {state === 'done' && <Link href="/sign-in?role=client" className="btn btn-navy mt-5 w-full">Sign in</Link>}
      {state === 'done' && <p className="mt-4 text-center text-[12px] text-soft">Team member? <Link href="/sign-in?role=staff" className={link}>Staff login</Link> · <Link href="/sign-in?role=admin" className={link}>Owner login</Link></p>}
      {state === 'ready' && (
        <form onSubmit={submit} className="mt-3">
          <p className="text-[13px] text-body">Login email: <b className="text-navy">{email}</b></p>
          <label className={cn(label, 'mt-4')} htmlFor="new">New password</label>
          <input id="new" type={show ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          <label className={cn(label, 'mt-3.5')} htmlFor="again">Type it again</label>
          <input id="again" type={show ? 'text' : 'password'} autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} className={input} />
          <label className="mt-3 flex items-center gap-2 text-[12px] text-body"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
          <ul className="mt-3 space-y-1 text-[12px]">
            {rules.map(([text, met]) => <li key={text} className={met ? 'font-semibold text-leaf' : 'text-soft'}>{met ? '✓' : '○'} {text}</li>)}
          </ul>
          {error && <p role="alert" className={alertClass}>{error}</p>}
          <button type="submit" disabled={busy || !ok} className="btn btn-navy mt-4 w-full disabled:opacity-50">Save password</button>
        </form>
      )}
      {state !== 'done' && <p className="mt-4 text-[12px] text-soft">Link expired? <Link href="/forgot-password" className={link}>Ask for a new one</Link></p>}
    </ClientLayout>
  );
}
