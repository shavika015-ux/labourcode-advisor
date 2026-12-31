import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, ChevronRight, Clock3, KeyRound, LogOut, Search, X } from 'lucide-react';
import { Link } from 'wouter';
import { useAppAuth, useUser } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { useWorkspaceHeaderData } from './workspace-header-data';

export interface WorkspaceSearchItem {
  id: string;
  kind: string;
  title: string;
  detail: string;
  href: string;
}

export interface WorkspaceNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
}

export interface WorkspaceAttendance {
  status: 'checked_in' | 'checked_out' | 'not_checked_in';
  checkInAt?: string;
  checkOutAt?: string;
}

export interface WorkspaceHeaderProps {
  title: string;
  homeHref?: string;
  showPasswordLink?: boolean;
  searchQuery?: string;
  searchItems?: WorkspaceSearchItem[];
  searchLoading?: boolean;
  searchError?: string | null;
  onSearchInput?: (query: string) => void;
  onRetrySearch?: () => void;
  notifications?: WorkspaceNotification[];
  notificationsLoading?: boolean;
  notificationsError?: string | null;
  onRetryNotifications?: () => void;
  onOpenNotification?: (notification: WorkspaceNotification) => void;
  onMarkNotification?: (notification: WorkspaceNotification) => void;
  onMarkNotificationsRead?: () => void;
  attendance?: WorkspaceAttendance;
  attendanceBusy?: boolean;
  attendanceError?: string | null;
  onCheckIn?: () => void;
  onCheckOut?: () => void;
  onLogout?: () => void | Promise<void>;
}

const roleLabel: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Super Admin',
  owner: 'Super Admin',
  manager: 'Manager',
  executive: 'Executive',
  content_editor: 'Content Editor',
  client_user: 'Client',
  client: 'Client',
};

const timeLabel = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
};

const kindLabel = (kind: string) => kind.replace(/[_-]+/g, ' ');

function WorkspaceHeaderView({
  title,
  homeHref,
  showPasswordLink = true,
  searchQuery,
  searchItems = [],
  searchLoading = false,
  searchError,
  onSearchInput,
  onRetrySearch,
  notifications = [],
  notificationsLoading = false,
  notificationsError,
  onRetryNotifications,
  onOpenNotification,
  onMarkNotification,
  onMarkNotificationsRead,
  attendance,
  attendanceBusy = false,
  attendanceError,
  onCheckIn,
  onCheckOut,
  onLogout,
}: WorkspaceHeaderProps) {
  const { user, isLoaded } = useUser();
  const { signOut } = useAppAuth();
  const [localQuery, setLocalQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notificationWrapRef = useRef<HTMLDivElement>(null);
  const query = searchQuery ?? localQuery;
  const name = user?.fullName || user?.emailAddress || '';
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const isClient = ['client', 'client_user'].includes(user?.role ?? '');
  const showAttendance = Boolean(attendance && !isClient);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!searchWrapRef.current?.contains(target)) setSearchOpen(false);
      if (!notificationWrapRef.current?.contains(target)) setNotificationsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const updateQuery = (value: string) => {
    setLocalQuery(value);
    onSearchInput?.(value);
    setSearchOpen(true);
  };

  const logout = async () => {
    if (onLogout) await onLogout();
    else await signOut({ redirectUrl: import.meta.env.BASE_URL });
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setSearchOpen(false);
      (event.currentTarget as HTMLInputElement).blur();
    }
  };

  const onNotificationKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') setNotificationsOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-30 -mx-4 mb-5 flex min-h-[66px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-[#fbfcfd]/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-9 lg:px-9"
      data-testid="workspace-header"
    >
      <div className="min-w-[150px] flex-1 sm:flex-none sm:min-w-[160px]">
        {homeHref && <Link href={homeHref} className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.09em] text-rust hover:underline">← Back to workspace</Link>}
        <p className={cn('truncate font-display text-[15px] font-bold leading-tight text-navy', homeHref && 'mt-0.5')}>{title}</p>
      </div>

      <div className="relative order-3 w-full min-w-0 sm:order-none sm:mx-auto sm:max-w-[410px] sm:flex-1" ref={searchWrapRef}>
        <label htmlFor="workspace-global-search" className="sr-only">Search workspace</label>
        <div className={cn(
          'flex h-10 items-center gap-2 rounded-[9px] border bg-white px-3 transition-colors',
          searchOpen ? 'border-[#b8c6d1]' : 'border-[#e5e9ed]',
        )}>
          <Search size={15} className="shrink-0 text-[#7b8791]" aria-hidden="true" />
          <input
            id="workspace-global-search"
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={onSearchKeyDown}
            placeholder="Search leads, clients, tickets..."
            autoComplete="off"
            aria-expanded={searchOpen}
            aria-controls="workspace-search-results"
            className="min-w-0 flex-1 bg-transparent text-[12px] text-navy outline-none placeholder:text-[#84909a]"
            data-testid="input-workspace-search"
          />
          {query && (
            <button type="button" onClick={() => updateQuery('')} aria-label="Clear search" className="grid size-6 place-items-center rounded text-[#71808c] hover:bg-mist">
              <X size={13} />
            </button>
          )}
        </div>
        {searchOpen && (
          <div id="workspace-search-results" role="region" aria-label="Search results" className="drop absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-xl border border-[#dfe5e9] bg-white shadow-[0_14px_36px_rgba(18,42,62,.14)]">
            <div className="flex items-center justify-between border-b border-[#edf0f2] px-3.5 py-2">
              <span className="text-[10px] font-bold uppercase tracking-[.1em] text-[#82909b]">Workspace search</span>
              {query.trim() && <span className="text-[10px] text-[#82909b]">{searchItems.length} {searchItems.length === 1 ? 'result' : 'results'}</span>}
            </div>
            {searchLoading ? (
              <div className="space-y-3 px-3.5 py-4" aria-label="Loading search results" aria-live="polite">
                <div className="owner-skeleton w-2/3" />
                <div className="owner-skeleton w-1/2" />
                <div className="owner-skeleton w-3/4" />
              </div>
            ) : searchError ? (
              <div className="px-4 py-4" role="alert">
                <p className="text-[12px] font-semibold text-[#9b4236]">{searchError}</p>
                {onRetrySearch && <button type="button" onClick={onRetrySearch} className="mt-2 text-[11px] font-bold text-rust underline underline-offset-2">Try again</button>}
              </div>
            ) : query.trim() && searchItems.length > 0 ? (
              <ul className="max-h-[min(60vh,360px)] overflow-y-auto py-1">
                {searchItems.map((item) => (
                  <li key={item.id}>
                    <Link href={item.href} onClick={() => setSearchOpen(false)} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#f5f7f8] focus-visible:bg-[#f5f7f8]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f3f5f6] text-[#637584]" aria-hidden="true"><Search size={14} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-navy">{item.title}</span>
                        <span className="mt-0.5 block truncate text-[10px] text-[#73818b]">{item.detail}</span>
                      </span>
                      <span className="shrink-0 rounded bg-[#f7f1e8] px-1.5 py-1 text-[9px] font-bold capitalize text-[#8b5c24]">{kindLabel(item.kind)}</span>
                      <ChevronRight size={14} className="shrink-0 text-[#9aa5ac]" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : query.trim() ? (
              <p className="px-4 py-5 text-center text-[11px] text-[#788691]" role="status">No matching records found.</p>
            ) : (
              <p className="px-4 py-5 text-center text-[11px] text-[#788691]">Start typing to search this workspace.</p>
            )}
          </div>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
        {showAttendance && attendance && (
          <div className="flex items-center gap-2 rounded-lg border border-[#e3e8e9] bg-white px-2.5 py-1.5">
            <span className={cn(
              'size-[7px] shrink-0 rounded-full',
              attendance.status === 'checked_in' ? 'bg-[#27875b]' : 'bg-[#a7b1b8]',
            )} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[10px] font-bold leading-tight text-navy">
                {attendance.status === 'checked_in' ? 'Checked in' : attendance.status === 'checked_out' ? 'Checked out' : 'Not checked in'}
              </span>
              <span className="block text-[9px] leading-tight text-[#77858e]">
                {attendance.status === 'checked_in'
                  ? (timeLabel(attendance.checkInAt) || 'On shift')
                  : attendance.status === 'checked_out' ? (timeLabel(attendance.checkOutAt) || 'Shift ended') : 'Attendance'}
              </span>
            </span>
            {attendance.status === 'checked_in' ? (
              <button type="button" onClick={onCheckOut} disabled={!onCheckOut || attendanceBusy} className="ml-1 rounded-md bg-[#edf5ef] px-2 py-1.5 text-[10px] font-bold text-[#246946] transition-colors hover:bg-[#e0efe4] disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-check-out">
                {attendanceBusy ? 'Saving' : 'Check out'}
              </button>
            ) : (
              <button type="button" onClick={onCheckIn} disabled={!onCheckIn || attendanceBusy} className="ml-1 rounded-md bg-[#1d7650] px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#185f41] disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-check-in">
                {attendanceBusy ? 'Saving' : 'Check in'}
              </button>
            )}
          </div>
        )}
        {attendanceError && <span role="alert" className="basis-full text-right text-[10px] font-semibold text-[#9b4236]">{attendanceError}</span>}

        <div className="relative" ref={notificationWrapRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((open) => !open)}
            onKeyDown={onNotificationKeyDown}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-controls="workspace-notifications"
            className="relative grid size-9 place-items-center rounded-lg border border-[#e5e9ed] bg-white text-[#34495a] transition-colors hover:border-[#cdd7dc] hover:bg-[#f8fafb]"
            data-testid="button-notifications"
          >
            <Bell size={16} />
            {notifications.length > 0 && <span className="absolute right-[7px] top-[7px] size-1.5 rounded-full bg-[#d7892e]" aria-label="Notifications available" />}
          </button>
          {notificationsOpen && (
            <section id="workspace-notifications" className="drop absolute right-0 top-[calc(100%+9px)] z-50 w-[min(350px,calc(100vw-32px))] overflow-hidden rounded-xl border border-[#dfe5e9] bg-white shadow-[0_14px_36px_rgba(18,42,62,.14)]" aria-label="Notifications">
              <div className="flex items-center justify-between border-b border-[#edf0f2] px-4 py-3">
                <div>
                  <h2 className="text-[13px] font-bold text-navy">Notifications</h2>
                  <p className="mt-0.5 text-[10px] text-[#788691]">Workspace updates</p>
                </div>
                {onMarkNotificationsRead && notifications.length > 0 && (
                  <button type="button" onClick={onMarkNotificationsRead} className="text-[10px] font-bold text-rust hover:underline">Mark all read</button>
                )}
              </div>
              {notificationsLoading ? (
                <div className="space-y-3 px-4 py-4" aria-label="Loading notifications" aria-live="polite">
                  <div className="owner-skeleton w-3/4" />
                  <div className="owner-skeleton w-1/2" />
                  <div className="owner-skeleton w-2/3" />
                </div>
              ) : notificationsError ? (
                <div className="px-4 py-4" role="alert">
                  <p className="text-[11px] font-semibold text-[#9b4236]">{notificationsError}</p>
                  {onRetryNotifications && <button type="button" onClick={onRetryNotifications} className="mt-2 text-[10px] font-bold text-rust underline underline-offset-2">Try again</button>}
                </div>
              ) : notifications.length ? (
                <ul className="max-h-[min(60vh,360px)] overflow-y-auto py-1">
                  {notifications.map((notification) => (
                    <li key={notification.id} className="group relative border-b border-[#f0f2f3] last:border-0">
                      <Link href={notification.href} onClick={() => { onOpenNotification?.(notification); setNotificationsOpen(false); }} className="flex gap-3 px-4 py-3 pr-12 hover:bg-[#f7f9fa] focus-visible:bg-[#f7f9fa]">
                        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#f7f1e8] text-[#8b5c24]" aria-hidden="true"><Bell size={13} /></span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold leading-snug text-navy">{notification.title}</span>
                          <span className="mt-1 block text-[10px] leading-relaxed text-[#74828d]">{notification.detail}</span>
                        </span>
                      </Link>
                      {onMarkNotification && <button type="button" onClick={() => onMarkNotification(notification)} aria-label={`Mark ${notification.title} as read`} title="Mark as read" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-[#84919a] opacity-100 hover:bg-[#edf5ef] hover:text-[#246946] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"><Check size={14} /></button>}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center px-5 py-7 text-center" role="status">
                  <span className="grid size-9 place-items-center rounded-full bg-[#f2f5f6] text-[#72818d]"><Clock3 size={16} /></span>
                  <p className="mt-2 text-[11px] font-bold text-navy">You are all caught up</p>
                  <p className="mt-1 text-[10px] text-[#7a8790]">New workspace updates will appear here.</p>
                </div>
              )}
            </section>
          )}
        </div>

        {isLoaded ? (
          <div className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f7ead8] text-[10px] font-extrabold text-[#80521c]" aria-hidden="true">{initials}</span>
            <span className="hidden min-w-0 lg:block">
              <b className="block max-w-[150px] truncate text-[10px] leading-tight text-navy">{name || 'Workspace user'}</b>
              <span className="mt-0.5 block text-[9px] leading-tight text-[#76838d]">{roleLabel[user?.role ?? ''] ?? 'Workspace user'}</span>
            </span>
          </div>
        ) : (
          <span className="owner-skeleton size-8 rounded-full" aria-label="Loading account" />
        )}

        {showPasswordLink && <Link href="/account/password" aria-label="Change password" title="Change password" className="grid size-9 place-items-center rounded-lg border border-[#e5e9ed] bg-white text-[#34495a] transition-colors hover:border-[#cdd7dc] hover:bg-[#f8fafb]" data-testid="link-change-password"><KeyRound size={15} /></Link>}
        <button type="button" onClick={() => void logout()} aria-label="Log out" title="Log out" className="grid size-9 place-items-center rounded-lg border border-[#e5e9ed] bg-white text-[#34495a] transition-colors hover:border-[#cdd7dc] hover:bg-[#f8fafb]" data-testid="button-log-out"><LogOut size={15} /></button>
      </div>
    </header>
  );
}

export function WorkspaceHeader(props: WorkspaceHeaderProps) {
  const data = useWorkspaceHeaderData();
  const [localQuery, setLocalQuery] = useState('');
  const query = props.searchQuery ?? localQuery;
  const filteredItems = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return [];
    return data.searchItems.filter((item) =>
      `${item.kind} ${item.title} ${item.detail}`.toLocaleLowerCase().includes(term),
    ).slice(0, 12);
  }, [data.searchItems, query]);

  return (
    <WorkspaceHeaderView
      {...props}
      searchQuery={query}
      searchItems={props.searchItems ?? filteredItems}
      searchLoading={props.searchLoading ?? data.isLoading}
      searchError={props.searchError ?? data.error}
      onSearchInput={props.onSearchInput ?? setLocalQuery}
      onRetrySearch={props.onRetrySearch ?? data.retry}
      notifications={props.notifications ?? data.notifications}
      notificationsLoading={props.notificationsLoading ?? data.isLoading}
      notificationsError={props.notificationsError ?? data.error}
      onRetryNotifications={props.onRetryNotifications ?? data.retry}
      attendance={props.attendance ?? data.attendance}
      attendanceBusy={props.attendanceBusy ?? data.attendanceBusy}
      attendanceError={props.attendanceError ?? data.attendanceError}
      onCheckIn={props.onCheckIn ?? data.checkIn}
      onCheckOut={props.onCheckOut ?? data.checkOut}
    />
  );
}
