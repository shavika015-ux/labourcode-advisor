import { useState } from 'react';
import { AuthError } from '@/lib/auth';
import { cn } from '@/lib/utils';

export async function orderApi<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api/orders${path}`, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new AuthError(data.error ?? 'Something went wrong. Please try again.', response.status);
  return data as T;
}

export const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;

const STEPS = ['Choose package', 'Pay', 'Approve agreement', 'Set password', 'Log in'];

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Progress">
      {STEPS.map((label, i) => (
        <li key={label} aria-current={i === current ? 'step' : undefined} className={cn('flex items-center gap-2 text-[12.5px] font-semibold', i === current ? 'text-navy' : 'text-soft')}>
          <span className={cn('flex size-6 items-center justify-center rounded-full text-[11px] font-bold', i < current ? 'bg-[#e6f2e9] text-[#267044]' : i === current ? 'bg-orange text-navy' : 'bg-[#e6ebf0]')}>{i < current ? '✓' : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

export interface PreviewMail { to: string; subject: string; html: string; link?: string }

/** Email is not connected in Preview, so this shows the message that would have been sent. */
export function MailPreview({ mail, label }: { mail: PreviewMail; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 w-full rounded-xl border border-dashed border-orange bg-cream p-3 text-left text-[12px] text-navy" data-testid="mail-preview">
      <p>Preview only: email is not set up yet, so nothing was sent.</p>
      <div className="mt-2 flex flex-wrap gap-4 font-bold text-rust">
        <button type="button" className="underline underline-offset-4" onClick={() => setOpen(!open)}>{open ? 'Hide email' : label}</button>
        {mail.link && <a className="underline underline-offset-4" href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}${mail.link}`} data-testid="link-mail-action">Open its link</a>}
      </div>
      {open && (
        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
          <p className="border-b border-line px-3 py-2"><b className="block">{mail.subject}</b>To: {mail.to}</p>
          {/* Scripts and navigation are blocked inside the frame. */}
          <iframe title={mail.subject} sandbox="" srcDoc={mail.html} className="h-[460px] w-full" />
        </div>
      )}
    </div>
  );
}
