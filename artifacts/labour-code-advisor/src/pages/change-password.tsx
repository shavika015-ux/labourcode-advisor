import { useEffect, useState, type FormEvent } from 'react';
import { Link, Redirect } from 'wouter';
import {
  Activity, AlignLeft, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Clock3, FileText,
  Filter, LayoutDashboard, ListChecks, LockKeyhole, Mail, MessageSquare, Palette, Search,
  ShieldCheck, SlidersHorizontal, Ticket, Users,
} from 'lucide-react';
import { useUser } from '@/lib/auth-context';
import { authApi, messageOf } from '@/lib/auth';
import { usePageTitle } from '@/components/blocks';
import { WorkspaceHeader } from '@/components/workspace-header';
import { WorkspaceSidebar, type SideSection } from '@/components/workspace-sidebar';
import { Logo } from '@/components/header';

type PasswordStatus = { hasPassword: boolean };

const signInRole = (role?: string) => {
  if (role === 'super_admin' || role === 'admin' || role === 'owner') return 'admin';
  if (role === 'manager' || role === 'executive' || role === 'content_editor') return 'staff';
  return 'client';
};
const workspaceHome = (role?: string) => {
  if (role === 'client' || role === 'client_user') return '/portal/client';
  if (role === 'executive') return '/portal/staff';
  if (role === 'content_editor') return '/portal/admin/cms/pages';
  return '/portal/admin';
};
const clientNav = [
  ['Dashboard', '/portal/client'],
  ['Tickets', '/portal/client/tickets'],
  ['Documents', '/portal/client/documents'],
  ['Users', '/portal/client/users'],
];

const adminNav = [
  { label: 'Dashboard', href: '/portal/admin', icon: LayoutDashboard },
  { label: 'Leads', href: '/portal/admin/leads', icon: Filter },
  { label: 'Agreements', href: '/portal/admin/agreements', icon: FileText },
  { label: 'Clients', href: '/portal/admin/clients', icon: Building2 },
  { label: 'Tickets', href: '/portal/admin/tickets', icon: MessageSquare },
  { label: 'Tasks', href: '/portal/admin/tasks', icon: ListChecks },
  { label: 'Attendance & Time', href: '/portal/admin/time', icon: Clock3 },
];
const cmsNav = [
  { label: 'Pages', href: '/portal/admin/cms/pages', icon: FileText },
  { label: 'Page Configuration', href: '/portal/admin/cms/config', icon: SlidersHorizontal },
  { label: 'Menus', href: '/portal/admin/cms/menus', icon: AlignLeft },
  { label: 'Service Pages', href: '/portal/admin/cms/service-pages', icon: BriefcaseBusiness },
  { label: 'Insights', href: '/portal/admin/cms/insights', icon: Search },
  { label: 'Library', href: '/portal/admin/cms/library', icon: FileText },
  { label: 'SEO & Redirects', href: '/portal/admin/cms/seo', icon: Search },
];
const adminSettings = [
  { label: 'Appearance', href: '/portal/admin/appearance', icon: Palette },
  { label: 'Users & Roles', href: '/portal/admin/users', icon: Users },
  { label: 'Email Templates', href: '/portal/admin/email-templates', icon: Mail },
  { label: 'Audit Log', href: '/portal/admin/audit', icon: ShieldCheck },
];
const staffNav = [
  { label: 'My Dashboard', href: '/portal/staff', icon: Activity },
  { label: 'My Tasks', href: '/portal/staff/tasks', icon: ListChecks },
  { label: 'My Tickets', href: '/portal/staff/tickets', icon: Ticket },
  { label: 'My Clients', href: '/portal/staff/clients', icon: BriefcaseBusiness },
  { label: 'Attendance & Time', href: '/portal/staff/time', icon: Clock3 },
  { label: 'Leave & Regularisation', href: '/portal/staff/requests', icon: CalendarDays },
  { label: 'Help & SOPs', href: '/portal/staff/help', icon: BookOpen },
];

function accountSections(role: string): SideSection[] {
  if (role === 'executive') {
    return [
      { title: 'My Work', items: staffNav.slice(0, 5) },
      { title: 'Requests', items: staffNav.slice(5) },
    ];
  }
  const isSuper = ['super_admin', 'admin', 'owner'].includes(role);
  const operations = isSuper ? adminNav : role === 'manager'
    ? adminNav.filter((item) => item.href !== '/portal/admin/agreements')
    : adminNav.filter((item) => item.href === '/portal/admin/time');
  const cms = role === 'executive' ? [] : cmsNav;
  return [
    { title: 'Operations', items: operations },
    { title: 'Website CMS', items: cms },
    { title: 'Owner Settings', items: isSuper ? adminSettings : [] },
  ];
}

export default function ChangePasswordPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [status, setStatus] = useState<PasswordStatus | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  usePageTitle('Change password | Labour Code Advisor');

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    void authApi<PasswordStatus>('password-status')
      .then(setStatus)
      .catch((caught: unknown) => setError(messageOf(caught)));
  }, [isLoaded, isSignedIn]);

  if (isLoaded && !isSignedIn) return <Redirect to={`/sign-in?role=${signInRole(user?.role)}`} />;

  const validPassword = newPassword.length >= 12
    && /[a-z]/.test(newPassword)
    && /[A-Z]/.test(newPassword)
    && /\d/.test(newPassword);
  const passwordsMatch = newPassword !== '' && newPassword === confirmPassword;
  const role = user?.role ?? '';
  const isClient = role === 'client' || role === 'client_user';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validPassword || !passwordsMatch || (status?.hasPassword && !currentPassword)) return;
    setBusy(true);
    setError('');
    setSaved(false);
    void authApi<void>('change-password', {
      ...(status?.hasPassword ? { currentPassword } : {}),
      newPassword,
    }).then(() => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaved(true);
    }).catch((caught: unknown) => setError(messageOf(caught)))
      .finally(() => setBusy(false));
  };

  if (!isLoaded) return <div className="grid min-h-[100dvh] place-items-center bg-[#f2f4f6] text-sm text-soft" role="status">Checking your secure workspace…</div>;
  if (!isSignedIn) return <Redirect to={`/sign-in?role=${signInRole(user?.role)}`} />;

  const passwordForm = (
    <section className="owner-panel p-5 shadow-xl shadow-navy/5 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-cream text-rust"><LockKeyhole size={20} /></span>
            <div>
              <h1 className="text-xl font-bold text-navy">Change password</h1>
              <p className="mt-1 text-sm text-body">Update the password for your account.</p>
            </div>
          </div>

          {!isLoaded || (isSignedIn && !status && !error) ? <p className="mt-6 text-sm text-soft" role="status">Loading account security…</p> : null}
          {error && <p role="alert" className="mt-5 rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-sm font-medium text-[#a11d1d]">{error}</p>}
          {status && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {status.hasPassword && (
                <label className="block text-sm font-semibold text-navy">
                  Current password
                  <input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="sw-field mt-1" />
                </label>
              )}
              <label className="block text-sm font-semibold text-navy">
                New password
                <input type="password" autoComplete="new-password" required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="sw-field mt-1" />
              </label>
              <label className="block text-sm font-semibold text-navy">
                Confirm new password
                <input type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="sw-field mt-1" />
              </label>
              <p className="text-xs text-soft">Use at least 12 characters, with uppercase and lowercase letters and a number.</p>
              {saved && <p role="status" className="rounded-lg bg-[#e3f4ea] px-3 py-2.5 text-sm font-semibold text-[#1f7a45]">Your password has been changed. Other signed-in devices were logged out.</p>}
              <button type="submit" disabled={busy || !validPassword || !passwordsMatch || (status.hasPassword && !currentPassword)} className="btn btn-navy w-full disabled:opacity-50">
                {busy ? 'Saving…' : 'Save new password'}
              </button>
            </form>
          )}
    </section>
  );

  if (isClient) {
    return (
      <div className="staff-shell min-h-[100dvh]" data-testid="workspace-password-client">
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
            <Link href="/portal/client" data-testid="link-client-home"><Logo /></Link>
            <nav aria-label="Client portal" className="flex flex-1 gap-1 overflow-x-auto">
              {clientNav.map(([label, href]) => <Link key={href} href={href} className="rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors hover:bg-cream">{label}</Link>)}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-[1200px] px-5 pb-7 pt-0">
          <WorkspaceHeader title="Account security" showPasswordLink={false} />
          <div className="mx-auto max-w-[560px] pt-6">{passwordForm}</div>
        </main>
      </div>
    );
  }

  const executive = role === 'executive';
  const pill = executive ? 'Staff · Executive'
    : role === 'content_editor' ? 'Content Editor'
      : role === 'manager' ? 'Manager' : 'Super Admin';
  return (
    <div className={`${executive ? 'staff-shell' : 'owner-shell'} md:flex`} data-testid="workspace-password">
      <WorkspaceSidebar
        home={workspaceHome(role)}
        label={executive ? 'Staff workspace navigation' : 'Owner workspace navigation'}
        current="/account/password"
        pill={pill}
        pillClass={executive ? 'bg-cream text-rust' : 'bg-orange text-navy'}
        sections={accountSections(role)}
      />
      <main className={`min-w-0 flex-1 px-4 pb-10 ${executive ? 'sm:px-6' : 'sm:px-7 lg:px-9'}`}>
        <WorkspaceHeader title="Account security" showPasswordLink={false} />
        <div className="mx-auto max-w-[1340px] pt-6">
          <div className="mx-auto max-w-[560px]">{passwordForm}</div>
        </div>
      </main>
    </div>
  );
}
