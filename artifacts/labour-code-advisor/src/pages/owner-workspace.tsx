import type { ReactNode } from 'react';
import { useUser } from '@/lib/auth-context';
import { Link, Redirect, useLocation } from 'wouter';
import {
  AlignLeft, Building2, Filter, Mail, MessageSquare, Pencil, BriefcaseBusiness, Clock3, FileText, LayoutDashboard, ListChecks, Palette, Search, ShieldCheck, SlidersHorizontal, Users,
} from 'lucide-react';
import {
  getListAdminLeadsQueryKey, getListAdminRecordsQueryKey, getListCmsPagesQueryKey, useListAdminLeads, useListAdminRecords, useListCmsPages,
} from '@workspace/api-client-react';
import { MenuEditor } from '@/components/menu-editor';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { WorkspaceHeader } from '@/components/workspace-header';
import { WithData } from './admin/common';
import { Dashboard } from './admin/dashboard';
import { Leads } from './admin/leads';
import { Agreements } from './admin/agreements';
import { Clients } from './admin/clients';
import { Tickets } from './admin/tickets';
import { Tasks } from './admin/tasks';
import { OwnTime, Time } from './admin/time';
import { Appearance } from './admin/appearance';
import { Audit, EmailTemplates, Users as UsersPage } from './admin/settings';
import { PageConfiguration, PageEditor, PageList, Seo } from './admin/website';
import LibraryAdmin from './admin/library';

const NAV = [
  { label: 'Dashboard', href: '/portal/admin', icon: LayoutDashboard },
  { label: 'Leads', href: '/portal/admin/leads', icon: Filter },
  { label: 'Agreements', href: '/portal/admin/agreements', icon: FileText },
  { label: 'Clients', href: '/portal/admin/clients', icon: Building2 },
  { label: 'Tickets', href: '/portal/admin/tickets', icon: MessageSquare },
  { label: 'Tasks', href: '/portal/admin/tasks', icon: ListChecks },
  { label: 'Attendance & Time', href: '/portal/admin/time', icon: Clock3 },
];
const CMS = [
  { label: 'Pages', href: '/portal/admin/cms/pages', icon: FileText },
  { label: 'Page Configuration', href: '/portal/admin/cms/config', icon: SlidersHorizontal },
  { label: 'Menus', href: '/portal/admin/cms/menus', icon: AlignLeft },
  { label: 'Service Pages', href: '/portal/admin/cms/service-pages', icon: BriefcaseBusiness },
  { label: 'Insights', href: '/portal/admin/cms/insights', icon: Pencil },
  { label: 'Library', href: '/portal/admin/cms/library', icon: FileText },
  { label: 'SEO & Redirects', href: '/portal/admin/cms/seo', icon: Search },
];
const SETTINGS = [
  { label: 'Appearance', href: '/portal/admin/appearance', icon: Palette },
  { label: 'Users & Roles', href: '/portal/admin/users', icon: Users },
  { label: 'Email Templates', href: '/portal/admin/email-templates', icon: Mail },
  { label: 'Audit Log', href: '/portal/admin/audit', icon: ShieldCheck },
];
const rolePill: Record<string, string> = { super_admin: 'Super Admin', manager: 'Manager', executive: 'Executive', content_editor: 'Content Editor', unassigned: 'Unassigned' };

/** Side menu counts. Each query only runs for roles the API allows to read it. */
function useAdminBadges(role: WorkspaceRole): Record<string, number> {
  const operations = role === 'super_admin' || role === 'manager' || role === 'executive';
  const isSuper = role === 'super_admin';
  const cms = isSuper || role === 'manager' || role === 'content_editor';
  const leads = useListAdminLeads(undefined, { query: { enabled: operations, queryKey: getListAdminLeadsQueryKey() } });
  const agreements = useListAdminRecords({ kind: 'agreement' }, { query: { enabled: isSuper, queryKey: getListAdminRecordsQueryKey({ kind: 'agreement' }) } });
  const tickets = useListAdminRecords({ kind: 'ticket' }, { query: { enabled: operations, queryKey: getListAdminRecordsQueryKey({ kind: 'ticket' }) } });
  const pages = useListCmsPages(undefined, { query: { enabled: cms, queryKey: getListCmsPagesQueryKey() } });
  return {
    '/portal/admin/leads': leads.data?.filter((lead) => lead.leadStage === 'new').length ?? 0,
    '/portal/admin/agreements': agreements.data?.filter((record) => ['awaiting', 'pending'].includes(record.status)).length ?? 0,
    '/portal/admin/tickets': tickets.data?.filter((record) => !['resolved', 'closed'].includes(record.status)).length ?? 0,
    '/portal/admin/cms/pages': pages.data?.filter((page) => page.status === 'draft').length ?? 0,
  };
}

type WorkspaceRole = 'super_admin' | 'manager' | 'executive' | 'content_editor' | 'unassigned';
const normalizeRole = (role: unknown): WorkspaceRole => role === 'admin' || role === 'owner' || role === 'super_admin' ? 'super_admin' : role === 'manager' || role === 'executive' || role === 'content_editor' ? role : 'unassigned';
const isOperationalPath = (path: string) => ['/portal/admin/leads','/portal/admin/clients','/portal/admin/tickets','/portal/admin/tasks','/portal/admin/time'].includes(path);
const isCmsPath = (path: string) => path.startsWith('/portal/admin/cms/');
const defaultRouteForRole = (role: WorkspaceRole) => role === 'executive' ? '/portal/staff' : role === 'content_editor' ? '/portal/admin/cms/pages' : role === 'unassigned' ? '/' : '/portal/admin';
const canVisit = (role: WorkspaceRole, path: string) => role === 'super_admin'
  || (role === 'manager' && (path === '/portal/admin' || isOperationalPath(path) || isCmsPath(path)))
  || (role === 'executive' && isOperationalPath(path))
  || (role === 'content_editor' && (isCmsPath(path) || path === '/portal/admin/time'));
function OwnerShell({ children, current, role }: { children: ReactNode; current: string; role: WorkspaceRole }) {
  const { isLoaded, isSignedIn } = useUser();
  const badges = useAdminBadges(isLoaded && isSignedIn && canVisit(role, current) ? role : 'unassigned');
  if (!isLoaded) return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f2f4f6] text-sm text-[#647789]" role="status" data-testid="status-session">Checking secure workspace…</div>;
  if (!isSignedIn) return <Redirect to="/sign-in?role=admin" />;
  if (!canVisit(role, current)) return <section className="flex min-h-[100dvh] items-center justify-center bg-[#f2f4f6] px-5 py-10"><div className="owner-panel max-w-[480px] p-8 text-center"><span className="mx-auto grid size-12 place-items-center rounded-xl bg-[#f5eddf] text-[#98601b]"><ShieldCheck size={21}/></span><p className="mt-5 text-[10px] font-bold uppercase tracking-[.15em] text-[#a66b23]">Restricted workspace</p><h1 className="mt-2 text-xl font-bold">This view is not available for your role</h1><p className="mt-3 text-sm leading-relaxed text-[#687b8a]">Your workspace navigation and controls follow your assigned role. The API independently enforces permissions for every operation.</p><Link href={defaultRouteForRole(role)} className="owner-button owner-button-primary mt-6" data-testid="link-role-home">Open your workspace</Link></div></section>;
  const visibleNav = role === 'executive'
    ? NAV.filter((item) => item.href !== '/portal/admin' && item.href !== '/portal/admin/agreements')
    : role === 'manager'
      ? NAV.filter((item) => item.href !== '/portal/admin/agreements')
      : role === 'content_editor' ? NAV.filter((item) => item.href === '/portal/admin/time') : NAV;
  const visibleCms = role === 'executive' ? [] : CMS;
  const withState = (items: typeof NAV) => items.map((item) => ({
    ...item,
    badge: badges[item.href],
    current: current === item.href || (item.href.endsWith('/pages') && current.startsWith('/portal/admin/cms/pages/')),
  }));
  const headerTitle = current === '/portal/admin' ? 'Operations dashboard'
    : [...NAV, ...CMS, ...SETTINGS].find((item) => item.href === current)?.label
      ?? (current.startsWith('/portal/admin/cms/pages/') ? 'Edit page' : 'Admin workspace');
  return <div className="owner-shell md:flex" data-testid="workspace-owner">
    <WorkspaceSidebar home={defaultRouteForRole(role)} label="Owner workspace navigation" current={current} pill={rolePill[role]} pillClass="bg-orange text-navy" sections={[
      { title: 'Operations', items: withState(visibleNav) },
      { title: 'Website CMS', items: withState(visibleCms).map((item) => ({ ...item, note: role === 'manager' ? 'VIEW' : undefined })) },
      { title: 'Owner Settings', items: role === 'super_admin' ? withState(SETTINGS) : [] },
    ]} />
    <main className="min-w-0 flex-1 px-4 pb-10 sm:px-7 lg:px-9">
      <WorkspaceHeader title={headerTitle} />
      <div className="mx-auto max-w-[1340px]">
        {children}
      </div>
    </main>
  </div>;
}

export default function OwnerWorkspace() {
  const [path] = useLocation();
  const { user } = useUser();
  const role = normalizeRole(user?.role);
  const readOnly = role === 'manager';
  const pageId = Number(path.match(/\/cms\/pages\/(\d+)/)?.[1] || 0);
  let content: ReactNode;
  if (path === '/portal/admin') content = <WithData>{(data) => <Dashboard data={data} />}</WithData>;
  else if (path === '/portal/admin/leads') content = <Leads />;
  else if (path === '/portal/admin/agreements') content = <Agreements />;
  else if (path === '/portal/admin/clients') content = <WithData>{(data) => <Clients data={data} />}</WithData>;
  else if (path === '/portal/admin/tickets') content = <WithData>{(data) => <Tickets data={data} />}</WithData>;
  else if (path === '/portal/admin/tasks') content = <WithData>{(data) => <Tasks data={data} />}</WithData>;
  // Content editors can only see their own time, so they get the personal timesheet.
  else if (path === '/portal/admin/time') content = role === 'content_editor' ? <OwnTime /> : <WithData>{(data) => <Time data={data} />}</WithData>;
  else if (path === '/portal/admin/cms/pages') content = <PageList readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/config') content = <PageConfiguration readOnly={readOnly} />;
  else if (pageId) content = <PageEditor key={pageId} id={pageId} readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/menus') content = <MenuEditor readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/service-pages') content = <PageList key="service" mode="service" readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/insights') content = <PageList key="insights" mode="insights" readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/seo') content = <Seo readOnly={readOnly} />;
  else if (path === '/portal/admin/cms/library') content = <LibraryAdmin readOnly={readOnly} />;
  else if (path === '/portal/admin/appearance') content = <Appearance />;
  else if (path === '/portal/admin/users') content = <UsersPage />;
  else if (path === '/portal/admin/email-templates') content = <EmailTemplates />;
  else if (path === '/portal/admin/audit') content = <Audit />;
  else content = <div className="owner-panel p-8 text-sm">This workspace route is unavailable.</div>;
  return <OwnerShell current={path} role={role}>{content}</OwnerShell>;
}
