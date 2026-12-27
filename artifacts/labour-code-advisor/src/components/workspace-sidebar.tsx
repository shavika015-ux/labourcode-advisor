import { useClerk, useUser } from '@clerk/react';
import { LogOut, type LucideIcon } from 'lucide-react';
import { Link } from 'wouter';
import { Logo } from '@/components/header';
import { cn } from '@/lib/utils';

export interface SideItem { label: string; href: string; icon: LucideIcon; badge?: number; current?: boolean; note?: string }
export interface SideSection { title: string; items: SideItem[] }

/** Side menu shared by the admin and staff workspaces. */
export function WorkspaceSidebar({ home, pill, pillClass, sections, current, label, status }: {
  home: string; pill: string; pillClass: string; sections: SideSection[]; current: string; label: string; status?: { label: string; dot: string; text: string };
}) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const name = user?.fullName || user?.primaryEmailAddress?.emailAddress || '';
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <aside className="side-menu">
      <div className="side-head">
        <Link href={home} data-testid="link-workspace-home"><Logo light /></Link>
        <span className={cn('mt-3 inline-block rounded-full px-3 py-1 text-[10.5px] font-bold', pillClass)} data-testid="text-workspace-role">{pill}</span>
      </div>
      <nav aria-label={label} className="side-nav">
        {sections.filter((section) => section.items.length).map((section) => (
          <div key={section.title} className="side-section">
            <p className="side-title">{section.title}</p>
            {section.items.map(({ label: text, href, icon: Icon, badge, current: isCurrent, note }) => (
              <Link key={href} href={href} aria-current={isCurrent ?? current === href ? 'page' : undefined} data-testid={`link-nav-${href.split('/').slice(2).join('-')}`}>
                <span className="side-icon"><Icon size={14} /></span>
                <span className="flex-1 whitespace-nowrap">{text}</span>
                {note && <span className="text-[9px] opacity-70">{note}</span>}
                {!!badge && <span className="side-badge" data-testid={`badge-${href.split('/').pop()}`}>{badge}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="side-user">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-orange text-[12px] font-bold text-navy">{initials}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-white" data-testid="text-user-name">
          {name}
          {status && (
            <span className={cn('mt-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold', status.text)}>
              <i className={cn('size-1.5 rounded-full', status.dot)} />{status.label}
            </span>
          )}
        </span>
        <button type="button" aria-label="Log out" data-testid="button-log-out" onClick={() => void signOut({ redirectUrl: import.meta.env.BASE_URL })} className="grid size-8 place-items-center rounded-lg text-ice hover:bg-white/10 hover:text-white"><LogOut size={15} /></button>
      </div>
    </aside>
  );
}
