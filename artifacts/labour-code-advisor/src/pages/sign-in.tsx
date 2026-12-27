import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth, useClerk } from '@clerk/react';
import { LockKeyhole } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { ClientLayout, OwnerLayout, StaffLayout } from '@/components/auth-layout';
import { usePageTitle } from '@/components/blocks';
import { authApi, AuthError, messageOf } from '@/lib/auth';
import { MailPreview, orderApi, type PreviewMail } from '@/components/order';
import { cn } from '@/lib/utils';

type Portal = 'client' | 'staff' | 'admin';
type Challenge = {
  status: 'code';
  challengeId: string;
  method: 'email' | 'totp';
  maskedEmail: string;
  previewCode?: string;
  enrol?: { secret: string; uri: string };
};
type Session = { ticket: string; proof: string; backupCodes?: string[] };

const titles: Record<Portal, string> = { client: 'Client sign in', staff: 'Staff sign in', admin: 'Owner sign in' };
const home: Record<Portal, string> = { client: '/portal/client', staff: '/portal/entry', admin: '/portal/admin' };
const ephemeralCookie = 'lca_open';

/** Signs a client out on the next browser session when "Keep me signed in" was left unticked. */
export function rememberChoice(keep: boolean) {
  if (keep) localStorage.removeItem('lca-ephemeral');
  else {
    localStorage.setItem('lca-ephemeral', '1');
    document.cookie = `${ephemeralCookie}=1; path=/; SameSite=Lax`;
  }
}
export const sessionExpiredByChoice = () =>
  localStorage.getItem('lca-ephemeral') === '1' && !document.cookie.includes(`${ephemeralCookie}=1`);

export default function SignInPage() {
  const query = new URLSearchParams(useSearch());
  const requested = query.get('role');
  const portal: Portal = requested === 'staff' || requested === 'admin' ? requested : 'client';
  usePageTitle(titles[portal]);
  return <SignInFlow key={portal} portal={portal} />;
}

function SignInFlow({ portal }: { portal: Portal }) {
  const clerk = useClerk();
  const { isLoaded, isSignedIn } = useAuth();
  const [, setLocation] = useLocation();
  const dark = portal === 'admin';

  const [mode, setMode] = useState<'password' | 'code'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [notActive, setNotActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState<{ preview?: PreviewMail } | null>(null);

  // Someone who is already fully signed in goes straight to their workspace.
  const checked = useRef(false);
  useEffect(() => {
    if (!isLoaded || checked.current) return;
    checked.current = true;
    if (!isSignedIn) return;
    void authApi<{ portal: Portal | null; verified: boolean }>('session')
      .then((session) => { if (session.verified && session.portal === portal) setLocation(home[portal], { replace: true }); })
      .catch(() => undefined);
  }, [isLoaded, isSignedIn, portal, setLocation]);

  function showCode(next: Challenge) {
    setChallenge(next);
    setCode(next.previewCode ?? '');
    setBackup(false);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotActive(false);
    setResent(null);
    try {
      await action();
    } catch (caught) {
      if (caught instanceof AuthError && caught.code === 'not_active') setNotActive(true);
      else setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  }

  async function startSession({ ticket, proof }: Session) {
    if (!clerk.client) throw new Error('Sign-in is still loading. Please try again.');
    if (clerk.session) await clerk.signOut(() => undefined);
    localStorage.removeItem('lca-ephemeral');
    const attempt = await clerk.client.signIn.create({ strategy: 'ticket', ticket });
    if (attempt.status !== 'complete') throw new Error('Sign-in could not be completed. Please contact our team.');
    await clerk.setActive({ session: attempt.createdSessionId });
    await authApi('session', { proof });
    if (portal === 'client') rememberChoice(keep);
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      if (challenge) {
        const session = await authApi<Session>('verify', { challengeId: challenge.challengeId, code, remember: keep });
        await startSession(session);
        if (session.backupCodes) setBackupCodes(session.backupCodes);
        else setLocation(home[portal]);
        return;
      }
      if (mode === 'code') {
        showCode(await authApi<Challenge>('email-code', { email }));
        return;
      }
      const result = await authApi<Challenge | ({ status: 'signed' } & Session)>('password', { email, password, portal });
      if (result.status === 'code') showCode(result);
      else {
        await startSession(result);
        setLocation(home[portal]);
      }
    });
  };

  const resend = () => void run(async () => {
    showCode(await authApi<Challenge>('resend', { challengeId: challenge!.challengeId }));
  });
  const back = () => { setChallenge(null); setCode(''); setError(''); };

  const label = cn('mb-1.5 block text-[12px] font-bold', dark ? 'text-white' : 'text-navy');
  const input = cn('w-full rounded-xl border px-3.5 py-3 text-[14px] outline-offset-2', dark ? 'border-white/15 bg-[#0b2037] text-white placeholder:text-white/40' : 'border-line bg-white text-navy');
  const primary = cn('btn w-full disabled:opacity-60', dark ? 'btn-orange' : 'btn-navy');
  const link = cn('font-semibold underline underline-offset-4', dark ? 'text-[#f6c98f]' : 'text-rust');
  const heading = 'font-display text-[27px] font-bold leading-tight';
  const forgot = <Link href="/forgot-password" className={link}>Forgot password?</Link>;

  const alert = error && (
    <p role="alert" className="mt-3 rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-[12.5px] font-semibold text-[#a11d1d]">{error}</p>
  );
  const preview = challenge?.previewCode && (
    <div className={cn('mt-5 rounded-xl border border-dashed p-3 text-center text-[12px]', dark ? 'border-orange/60 text-ice' : 'border-orange bg-cream text-navy')} data-testid="preview-code">
      Preview only, {challenge.method === 'totp' ? 'authenticator code' : 'email is not set up yet'}. Your code:
      <button type="button" className="mt-1 block w-full font-display text-[22px] font-bold tracking-[.25em]" onClick={() => setCode(challenge.previewCode!)}>{challenge.previewCode}</button>
    </div>
  );

  let body: ReactNode;
  if (backupCodes) {
    body = (
      <>
        <h2 className={heading}>Save your backup codes</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ice">Each code works once if you lose your authenticator. They are not shown again.</p>
        <ul className="my-5 grid grid-cols-2 gap-2 font-mono text-[14px]">{backupCodes.map((item) => <li key={item} className="rounded-lg bg-[#0b2037] px-3 py-2 text-center">{item}</li>)}</ul>
        <button type="button" className={primary} onClick={() => setLocation(home[portal])}>I have saved them</button>
      </>
    );
  } else if (challenge?.method === 'totp') {
    body = (
      <form onSubmit={submit}>
        <h2 className={heading}>{challenge.enrol ? 'Set up your authenticator' : backup ? 'Backup code' : 'Authenticator code'}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ice">
          {challenge.enrol ? 'Add this key to your authenticator app, then enter the 6-digit code it shows.' : backup ? 'Enter one of the backup codes you saved.' : 'Open your authenticator app and enter the 6-digit code for Labour Code Advisor.'}
        </p>
        {challenge.enrol && (
          <div className="mt-4 rounded-xl bg-[#0b2037] p-3 text-center">
            <p className="break-all font-mono text-[13px]">{challenge.enrol.secret}</p>
            <a href={challenge.enrol.uri} className={cn(link, 'mt-2 inline-block text-[12px]')}>Open in authenticator app</a>
          </div>
        )}
        <label className={cn(label, 'mt-5')} htmlFor="code">Code</label>
        <input id="code" autoFocus required autoComplete="one-time-code" inputMode={backup ? 'text' : 'numeric'} maxLength={backup ? 10 : 6} value={code} onChange={(e) => setCode(backup ? e.target.value : e.target.value.replace(/\D/g, ''))} className={cn(input, 'text-center font-display text-[20px] font-bold tracking-[.4em]')} />
        {alert}
        <button type="submit" disabled={busy || code.length < (backup ? 10 : 6)} className={cn(primary, 'mt-4')}>Verify &amp; open admin dashboard</button>
        <div className="mt-4 flex justify-between text-[12px]">
          <button type="button" onClick={back}>← Back</button>
          {!challenge.enrol && <button type="button" className={link} onClick={() => { setBackup(!backup); setCode(''); }}>{backup ? 'Use authenticator app' : 'Use a backup code'}</button>}
        </div>
        {preview}
      </form>
    );
  } else if (challenge) {
    body = (
      <form onSubmit={submit}>
        {portal === 'staff' && <p className="text-[12px] text-soft">Step 2 of 2 · Two-factor verification</p>}
        <h2 className={cn(heading, 'mt-1 text-navy')}>Enter your 6-digit code</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-body">
          {portal === 'client'
            ? <>If <b>{challenge.maskedEmail}</b> has an active login, we have sent a code to it. The code works for 10 minutes.</>
            : <>We sent a code to <b>{challenge.maskedEmail}</b>. It expires in 10 minutes.</>}
        </p>
        <div className="relative mt-5">
          <div className="grid grid-cols-6 gap-2" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={cn('flex h-12 items-center justify-center rounded-lg border font-display text-[18px] font-bold text-navy', error ? 'border-[#b42318]' : i === code.length ? 'border-navy' : 'border-line')}>{code[i]}</span>
            ))}
          </div>
          <input aria-label="6-digit code" autoFocus autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="absolute inset-0 w-full cursor-text opacity-[0.01]" />
        </div>
        {alert}
        <button type="submit" disabled={busy || code.length < 6} className={cn(primary, 'mt-4')}>{portal === 'client' ? 'Verify and sign in' : 'Verify & open my dashboard'}</button>
        <div className="mt-4 flex justify-between text-[12px]">
          <button type="button" className="font-semibold text-navy underline underline-offset-4" onClick={back}>{portal === 'client' ? 'Use another email' : 'Back'}</button>
          <button type="button" className={link} disabled={busy} onClick={resend}>Send a new code</button>
        </div>
        {preview}
      </form>
    );
  } else {
    body = (
      <form onSubmit={submit}>
        {dark && <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.12em] text-orange"><span className="flex size-8 items-center justify-center rounded-lg bg-orange text-navy"><LockKeyhole size={16} /></span>Restricted · Owner &amp; Super Admin</p>}
        {portal === 'staff' && <p className="text-[12px] text-soft">Step 1 of 2</p>}
        <h2 className={cn(heading, !dark && 'mt-1 text-navy')}>{portal === 'client' ? 'Sign in to the client portal' : titles[portal]}</h2>
        {portal === 'client' && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-mist p-1">
            {(['password', 'code'] as const).map((item) => (
              <button key={item} type="button" aria-pressed={mode === item} onClick={() => { setMode(item); setError(''); setNotActive(false); }} className={cn('rounded-lg py-2 text-[12px] font-semibold', mode === item ? 'bg-white text-navy shadow-sm' : 'text-soft')}>
                {item === 'password' ? 'Password' : 'Email code'}
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 space-y-3.5">
          <div>
            <label className={label} htmlFor="email">{dark ? 'Email' : 'Work email'}</label>
            <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={portal === 'client' ? 'name@company.com' : portal === 'staff' ? 'name@labourcodeadvisor.com' : 'owner@labourcodeadvisor.com'} className={input} />
          </div>
          {mode === 'password' && (
            <div>
              <label className={label} htmlFor="password">Password</label>
              <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={input} />
            </div>
          )}
        </div>
        {mode === 'code' && <p className="mt-3 text-[12.5px] text-body">We will email you a 6-digit code. You do not need your password.</p>}
        {!dark && mode === 'password' && (
          <div className="mt-3 flex items-center justify-between gap-3 text-[12px]">
            <label className="flex items-center gap-2 text-body"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />{portal === 'client' ? 'Keep me signed in' : 'Remember this device'}</label>
            {forgot}
          </div>
        )}
        {alert}
        <button type="submit" disabled={busy || !isLoaded} className={cn(primary, 'mt-4')}>{busy ? 'Please wait…' : mode === 'code' ? 'Send code' : portal === 'client' ? 'Sign in' : 'Continue'}</button>
        {notActive && (
          <div role="alert" className="mt-4 rounded-xl border border-orange/50 bg-cream p-4 text-[12.5px] leading-relaxed text-navy">
            <b className="block">Your login is not active yet</b>
            Please approve your client agreement, or upload the signed copy. We then email you a link to set your password.
            <button type="button" className={cn(link, 'mt-2 block')} disabled={busy} onClick={() => void orderApi<{ preview?: PreviewMail }>('/resend', { email }).then(setResent).catch((e) => setError(messageOf(e)))}>Send the email again</button>
            {resent && <p role="status" className="mt-2">If an agreement is waiting for this email, we have sent it again.</p>}
            {resent?.preview && <MailPreview mail={resent.preview} label="Open the agreement email" />}
            <Link href="/contact?topic=Portal%20access" className={cn(link, 'mt-2 block')}>Still stuck? Contact our team</Link>
          </div>
        )}
        {dark && (
          <div className="mt-5 border-t border-white/10 pt-4 text-[11.5px] leading-relaxed text-ice">
            <p>2FA is required · 5 failed attempts lock the account for 30 minutes</p>
            <p>Every sign-in is recorded in the audit log</p>
            <p className="mt-2">{forgot}</p>
          </div>
        )}
      </form>
    );
  }

  const staffLink = <Link href="/sign-in?role=staff" className={link}>Staff login</Link>;
  const clientLink = <Link href="/sign-in?role=client" className={link}>Client login</Link>;
  const ownerLink = <Link href="/sign-in?role=admin" className={link}>Owner login</Link>;

  if (dark) return <OwnerLayout footer={<>Not the owner? {staffLink} · {clientLink}</>}>{body}</OwnerLayout>;
  if (portal === 'staff') {
    return (
      <StaffLayout>
        {body}
        {!challenge && (
          <p className="mt-6 border-t border-line pt-4 text-center text-[12px] leading-relaxed text-soft">
            Are you a client? {clientLink}<br />Owner or Super Admin? {ownerLink}
          </p>
        )}
      </StaffLayout>
    );
  }
  return (
    <ClientLayout title="Your compliance, one place." text="Raise and track tickets, share documents and see every reply from your Labour Code Advisor team.">
      {body}
      <p className="mt-5 text-center text-[12px] text-soft">New client? <Link href="/buy" className={link}>Buy a package</Link> · <Link href="/contact?topic=Portal%20access" className={link}>Get support</Link></p>
      <p className="mt-3 text-center text-[11.5px] text-soft">Team member? {staffLink} · Owner? {ownerLink}</p>
    </ClientLayout>
  );
}
