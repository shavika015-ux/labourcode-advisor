import { SignUp } from '@clerk/react';
import { Link } from 'wouter';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { usePageTitle } from '@/components/blocks';
import { ClientLayout } from '@/components/auth-layout';

function hasInviteTicket() {
  return Boolean(new URLSearchParams(window.location.search).get('__clerk_ticket')?.trim());
}

export default function InvitationSignUpPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
  const signUpPath = `${basePath}/sign-up`;
  const signInPath = `${basePath}/sign-in`;
  const ticketPresent = hasInviteTicket();
  usePageTitle(ticketPresent ? 'Accept workspace invitation' : 'Invitation required');

  if (!ticketPresent) {
    return <main className="auth-owner flex min-h-[100dvh] items-center justify-center px-5 py-12" data-testid="sign-up-invitation-gate">
      <section className="w-full max-w-[460px] rounded-[22px] border border-white/10 bg-[#112d49] p-7 text-white shadow-2xl shadow-black/20 sm:p-9">
        <span className="flex size-10 items-center justify-center rounded-xl bg-orange text-navy"><LockKeyhole size={19}/></span>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[.15em] text-orange">Invitation only</p>
        <h1 className="mt-2 font-display text-2xl font-bold">A workspace invitation is required.</h1>
        <p className="mt-3 text-sm leading-relaxed text-ice">Open the secure invitation link from your email to continue. New account registration is not available from this page.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/sign-in?role=admin" className="btn btn-orange btn-sm" data-testid="link-invitation-sign-in"><ShieldCheck size={15}/>Owner sign in</Link>
          <Link href="/contact?topic=Portal%20access" className="btn btn-line btn-sm" data-testid="link-request-portal-access">Request access</Link>
        </div>
      </section>
    </main>;
  }

  return <ClientLayout title="One last step." text="Set a password and your portal is open.">
    <div data-testid="sign-up-invitation-acceptance">
      <SignUp
        routing="path"
        path={signUpPath}
        signInUrl={signInPath}
        forceRedirectUrl={`${basePath}/portal/entry`}
      />
    </div>
  </ClientLayout>;
}
