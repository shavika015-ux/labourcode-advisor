import { Redirect, Link, useParams } from 'wouter';
import { useUser } from '@clerk/react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { Squares, usePageTitle } from '@/components/blocks';
import NotFound from '@/pages/not-found';
import { EMAIL } from '@/data/site';
import { useSiteSettings } from '@/lib/site-settings';

const roles: Record<string, { label: string; title: string; summary: string; modules: string[]; claim: string[] }> = {
  client: {
    label: 'Client workspace',
    title: 'Compliance, all in one place.',
    summary: 'Your compliance status, reports and open support tickets will be available here.',
    modules: ['Compliance status and reports', 'Raise and track tickets', 'Documents and filing proof'],
    claim: ['client', 'client_user'],
  },
  staff: {
    label: 'Team workspace',
    title: 'Your day, in one place.',
    summary: 'Your dashboard brings together today’s tasks, client tickets and your timesheet.',
    modules: ['Today’s tasks and due dates', 'Tickets from your clients', 'Client records and documents', 'Check-in, timer and timesheet'],
    claim: ['staff', 'manager', 'executive', 'content_editor'],
  },
  admin: {
    label: 'Restricted · Owner & Super Admin',
    title: 'Owner workspace',
    summary: 'Manage leads, clients, tickets, tasks, team access and hours.',
    modules: ['Leads, clients and CMS', 'Tickets, tasks and team hours', 'Users, roles and audit'],
    claim: ['admin', 'owner', 'super_admin'],
  },
};

function Portal({ role }: { role: keyof typeof roles }) {
  const { phone, phoneHref } = useSiteSettings();
  const config = roles[role];
  const { isLoaded, isSignedIn, user } = useUser();
  usePageTitle(`${config.label} | Labour Code Advisor`);

  if (!isLoaded) {
    return <div className="flex min-h-[100dvh] items-center justify-center text-soft" role="status">Checking your secure session…</div>;
  }

  if (!isSignedIn) {
    return <Redirect to={`/sign-in?role=${role}`} />;
  }

  const accountRole = user.publicMetadata.role;
  if (typeof accountRole !== 'string' || !config.claim.includes(accountRole)) {
    return (
      <section className="flex min-h-[100dvh] items-center justify-center bg-mist px-5 py-12">
        <div className="w-full max-w-[520px] rounded-3xl border border-line bg-white p-7 text-center shadow-xl shadow-navy/5 sm:p-10">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-cream text-rust"><LockKeyhole size={23} /></span>
          <p className="eyebrow mt-6">Access restricted</p>
          <h1 className="h2 mt-2">This account does not have {config.label.toLowerCase()} access.</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-body">Portal access is provided to approved accounts only. Contact our team if you believe you should have access.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <a className="btn btn-navy" href={`mailto:${EMAIL}`}>Contact support</a>
            <Link className="btn btn-soft" href="/sign-in?role=client">Switch account</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[100dvh] bg-mist px-5 py-12 sm:py-16">
      <div className="mx-auto max-w-[1000px]">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-navy hover:text-rust">
          <span className="grid size-8 grid-cols-2 gap-1">
            <i className="rounded-sm bg-navy" /><i className="rounded-sm bg-orange" /><i className="rounded-sm bg-navy" /><i className="rounded-sm bg-navy" />
          </span>
          Labour Code Advisor
        </Link>
        <div className="mt-10 overflow-hidden rounded-3xl border border-line bg-white shadow-xl shadow-navy/5 sm:mt-14">
          <div className="bg-navy px-6 py-8 text-white sm:px-10 sm:py-10">
            <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[.11em] text-orange"><ShieldCheck size={16} />{config.label}</div>
            <h1 className="h2 mt-4 text-white">{config.title}</h1>
            <p className="mt-3 max-w-[680px] text-[16px] leading-relaxed text-ice">{config.summary}</p>
          </div>
          <div className="grid gap-3 p-6 sm:grid-cols-2 sm:p-10">
            {config.modules.map((module, i) => (
              <div key={module} className="flex min-h-[68px] items-center gap-3 rounded-xl bg-mist px-4 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cream text-[12px] font-bold text-rust">{i + 1}</span>
                <span className="text-[14px] font-semibold text-navy">{module}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-line px-6 py-5 text-[14px] leading-relaxed text-body sm:px-10">
            This account is signed in, but the workspace features shown above have not been activated yet. For help, call <a href={phoneHref} className="font-semibold text-navy underline underline-offset-4">{phone}</a> or email <a href={`mailto:${EMAIL}`} className="font-semibold text-navy underline underline-offset-4">{EMAIL}</a>.
          </div>
        </div>
      </div>
    </section>
  );
}

export default function PortalPage() {
  const { role } = useParams<{ role: string }>();
  return role && role in roles ? <Portal role={role as keyof typeof roles} /> : <NotFound />;
}
