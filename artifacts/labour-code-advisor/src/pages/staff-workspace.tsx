import type { ReactNode } from 'react';
import { useUser } from '@/lib/auth-context';
import { Activity, BookOpen, BriefcaseBusiness, CalendarDays, Clock3, ListChecks, ShieldCheck, Ticket } from 'lucide-react';
import { Link, Redirect, useLocation } from 'wouter';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { WorkspaceHeader } from '@/components/workspace-header';
import { taskOpen, ticketOpen, presenceStyles, usePresence, useStaffData, type StaffData } from './staff/data';
import { Dashboard } from './staff/dashboard';
import { TasksPage } from './staff/tasks';
import { TicketsPage } from './staff/tickets';
import { ClientsPage } from './staff/clients';
import { RequestsPage, TimePage } from './staff/time';
import { HelpPage } from './staff/help';

const NAV = [
  { label: 'My Dashboard', href: '/portal/staff', icon: Activity },
  { label: 'My Tasks', href: '/portal/staff/tasks', icon: ListChecks },
  { label: 'My Tickets', href: '/portal/staff/tickets', icon: Ticket },
  { label: 'My Clients', href: '/portal/staff/clients', icon: BriefcaseBusiness },
  { label: 'Attendance & Time', href: '/portal/staff/time', icon: Clock3 },
  { label: 'Leave & Regularisation', href: '/portal/staff/requests', icon: CalendarDays },
  { label: 'Help & SOPs', href: '/portal/staff/help', icon: BookOpen },
];
const pages: Record<string, (props: { data: StaffData }) => ReactNode> = {
  '/portal/staff': Dashboard,
  '/portal/staff/tasks': TasksPage,
  '/portal/staff/tickets': TicketsPage,
  '/portal/staff/clients': ClientsPage,
  '/portal/staff/time': TimePage,
  '/portal/staff/requests': RequestsPage,
  '/portal/staff/help': HelpPage,
};
const roleNames: Record<string, string> = { executive: 'Executive', manager: 'Manager', super_admin: 'Super Admin', admin: 'Super Admin', owner: 'Super Admin' };

function Workspace({ path, role }: { path: string; role: string }) {
  const data = useStaffData();
  const { status } = usePresence(data);
  const badges: Record<string, number> = {
    '/portal/staff/tasks': data.tasks.filter(taskOpen).length,
    '/portal/staff/tickets': data.tickets.filter(ticketOpen).length,
  };
  const items = NAV.map((entry) => ({ ...entry, badge: badges[entry.href] }));
  const Page = pages[path];
  const headerTitle = NAV.find((item) => item.href === path)?.label ?? 'Staff workspace';
  return (
    <div className="staff-shell md:flex" data-testid="staff-workspace">
      <WorkspaceSidebar home="/portal/staff" label="Staff workspace navigation" current={path} status={presenceStyles[status]} pill={`Staff · ${roleNames[role]}`} pillClass="bg-cream text-rust"
        sections={[{ title: 'My Work', items: items.slice(0, 5) }, { title: 'Requests', items: items.slice(5) }]} />
      <main className="min-w-0 flex-1 px-4 pb-10 sm:px-6">
        <WorkspaceHeader title={headerTitle} />
        <div className="mx-auto max-w-[1200px]">
          {data.loading ? <p role="status" className="sw-panel p-6 text-sm">Loading your work…</p>
            : data.error ? <div role="alert" className="sw-panel p-6 text-sm">This view couldn’t load. <button type="button" className="font-bold underline" onClick={data.retry}>Try again</button></div>
              : <Page data={data} />}
        </div>
      </main>
    </div>
  );
}

export default function StaffWorkspace() {
  const [location] = useLocation();
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return <div className="grid min-h-[100dvh] place-items-center text-sm text-soft" role="status">Checking your secure workspace…</div>;
  if (!isSignedIn) return <Redirect to="/sign-in?role=staff" />;
  const role = String(user?.role ?? '');
  if (!roleNames[role]) {
    return (
      <section className="grid min-h-[100dvh] place-items-center bg-mist px-5">
        <div className="sw-panel max-w-lg p-8 text-center">
          <ShieldCheck className="mx-auto text-rust" size={28} />
          <h1 className="mt-4 text-xl font-bold">Staff workspace access only</h1>
          <Link className="sw-button mt-5" href="/portal/entry">Return to your workspace</Link>
        </div>
      </section>
    );
  }
  return <Workspace path={pages[location] ? location : '/portal/staff'} role={role} />;
}
