import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import { useSiteSettings } from '@/lib/site-settings';
import { CustomLogo } from '@/components/custom-logo';

export function BrandLogo({ light = false }: { light?: boolean }) {
  const { logo, logoDark } = useSiteSettings();
  if (logo || logoDark) return <CustomLogo light={light} logo={logo} logoDark={logoDark} />;
  return (
    <span className={cn('inline-flex items-center gap-2.5', light ? 'text-white' : 'text-navy')}>
      <img src={`${import.meta.env.BASE_URL}${light ? 'logo-white.svg' : 'logo.svg'}`} alt="" width="36" height="36" />
      <span className="leading-tight">
        <span className="block text-[15px] font-bold">Labour Code</span>
        <span className={cn('block text-[8px] font-semibold uppercase tracking-[.22em]', light ? 'text-orange' : 'text-rust')}>Advisor</span>
      </span>
    </span>
  );
}

function Home({ light }: { light?: boolean }) {
  return <Link href="/" aria-label="Labour Code Advisor home" className="w-fit"><BrandLogo light={light} /></Link>;
}

/** Split screen with the navy client panel. */
export function ClientLayout({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="auth-shell min-h-[100dvh]">
      <section className="auth-intro flex flex-col justify-between gap-10 bg-navy px-6 py-7 text-white sm:px-10 sm:py-9">
        <Home light />
        <div className="max-w-[520px]">
          <h1 className="h2 text-white">{title}</h1>
          <p className="mt-4 max-w-[440px] text-[15px] leading-[1.7] text-ice">{text}</p>
        </div>
        <div className="hidden w-fit grid-cols-2 gap-3 min-[901px]:grid" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <i key={i} className={cn('size-14 rounded-xl', i === 1 ? 'bg-orange' : 'bg-white/10')} />)}
        </div>
      </section>
      <Panel>{children}</Panel>
    </div>
  );
}

const staffPoints = [
  ['TS', 'Today’s tasks and due dates'],
  ['TK', 'Tickets from your clients'],
  ['CL', 'Client records and documents'],
  ['HR', 'Check-in, timer and timesheet'],
];

export function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell min-h-[100dvh]">
      <section className="auth-intro flex flex-col justify-between gap-10 bg-cream px-6 py-7 sm:px-10 sm:py-9">
        <Home />
        <div className="max-w-[520px]">
          <span className="inline-flex rounded-full bg-navy px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-white">Team workspace</span>
          <h1 className="h2 mt-5">Your day, in one place.</h1>
          <p className="mt-4 max-w-[460px] text-[15px] leading-[1.7] text-[#594a39]">After signing in you’ll land on your dashboard with today’s tasks, open tickets for your clients and your timesheet.</p>
          <ul className="mt-6 space-y-2.5">
            {staffPoints.map(([mark, point]) => (
              <li key={mark} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-[13px] text-navy">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-navy text-[10px] font-bold text-white">{mark}</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[12px] text-[#594a39]">Access is limited to the clients assigned to you.</p>
      </section>
      <Panel>{children}</Panel>
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col justify-center bg-white px-5 py-12 sm:px-10">
      <div className="mx-auto w-full max-w-[400px]">{children}</div>
    </section>
  );
}

export function OwnerLayout({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <div className="auth-owner relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 py-12">
      <div className="auth-owner-squares" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-7 flex justify-center"><Home light /></div>
        <section className="rounded-[22px] border border-white/10 bg-[#112d49] p-6 text-white shadow-2xl shadow-black/20 sm:p-8">{children}</section>
        <p className="mt-6 text-center text-[13px] text-ice">{footer}</p>
      </div>
    </div>
  );
}
