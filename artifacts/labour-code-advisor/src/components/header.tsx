import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Menu, Search, User, X } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { SearchDialog } from '@/components/dialogs';
import { MenuLink } from '@/components/menu-link';
import { cn } from '@/lib/utils';
import type { CmsMenuItem } from '@workspace/api-client-react';
import { aboutLinks, childrenOf, moreLinks, useSiteMenu } from '@/lib/menu';
import {
  allServices, ARTICLE, codes, EMAIL, januaryDates, READINESS, serviceGroups, serviceHref,
} from '@/data/site';
import { useSiteSettings } from '@/lib/site-settings';
import { CustomLogo } from '@/components/custom-logo';

export function Logo({ light }: { light?: boolean }) {
  const { logo, logoDark } = useSiteSettings();
  if (logo || logoDark) return <CustomLogo light={light} logo={logo} logoDark={logoDark} />;
  const base = light ? 'bg-white' : 'bg-navy';
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="logo-mark grid grid-cols-2 gap-[2px]">
        {[base, 'bg-orange', base, base].map((c, i) => <span key={i} className={cn('size-[14px] rounded-[4px]', c)} />)}
      </span>
      <span className="leading-none">
        <span className={cn('block font-display text-[15px] font-bold', light ? 'text-white' : 'text-navy')}>Labour Code</span>
        <span className={cn('mt-1 block text-[8px] font-semibold tracking-[.34em]', light ? 'text-orange' : 'text-rust')}>ADVISOR</span>
      </span>
    </span>
  );
}

type MenuId = string;
type PanelId = 'services' | 'codes' | 'resources' | 'about';

const panels: Record<string, PanelId> = { '/services': 'services', '/new-labour-codes': 'codes', '/resources': 'resources', '/about': 'about' };

const loginLinks = [
  ['CL', 'Client login', 'Tickets, documents and compliance status', '/sign-in?role=client'],
  ['ST', 'Staff login', 'Tasks, tickets, clients and timesheet', '/sign-in?role=staff'],
];

/** A submenu column. Each item with children opens another column beside it. */
function Flyout({ items, all, toLeft, level = 1 }: { items: CmsMenuItem[]; all: CmsMenuItem[]; toLeft: boolean; level?: number }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [flip, setFlip] = useState(false);
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect();
    if (box && (box.right > document.documentElement.clientWidth || box.left < 0)) setFlip(true);
  }, []);
  const left = flip ? !toLeft : toLeft;
  return (
    <ul ref={ref} className={cn('drop absolute z-20 w-[168px] rounded-xl border border-line bg-white p-1.5 shadow-[0_18px_44px_-14px_rgba(15,42,69,.35)]', level === 1 ? 'top-1' : '-top-1.5', left ? 'right-[calc(100%-2px)]' : 'left-[calc(100%-2px)]')}>
      {items.map((item) => {
        const children = childrenOf(all, item.id);
        const open = openId === item.id && children.length > 0;
        return (
          <li key={item.id} className="relative" onPointerEnter={() => setOpenId(item.id)} onFocus={() => setOpenId(item.id)}>
            <MenuLink item={item} aria-expanded={children.length ? open : undefined} className={cn('flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] font-medium hover:bg-cream', open && 'bg-cream font-semibold')}>
              {left && children.length > 0 && <ChevronLeft size={13} aria-hidden="true" className="text-rust" />}
              <span className="flex-1">{item.label}</span>
              {!left && children.length > 0 && <ChevronRight size={13} aria-hidden="true" className="text-rust" />}
            </MenuLink>
            {open && level < 3 && <Flyout items={children} all={all} toLeft={left} level={level + 1} />}
          </li>
        );
      })}
    </ul>
  );
}

function ServiceRow({ item, all, path, toLeft }: { item: CmsMenuItem; all: CmsMenuItem[]; path: string; toLeft: boolean }) {
  const [open, setOpen] = useState(false);
  const known = allServices.find((s) => serviceHref(s) === item.path);
  const children = childrenOf(all, item.id);
  const here = path === item.path;
  const Chevron = toLeft ? ChevronLeft : ChevronRight;
  return (
    <li
      className="relative" onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)} onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <MenuLink
        item={item} aria-current={here ? 'page' : undefined} aria-expanded={children.length ? open : undefined}
        className={cn('flex items-center gap-3 rounded-[10px] border px-3 py-[7px] transition-colors', here ? 'border-orange bg-cream' : open ? 'border-line bg-mist' : 'border-transparent')}
      >
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-[9px] text-[11.5px] font-bold transition-colors', here ? 'bg-orange text-navy' : open ? 'bg-navy text-white' : 'bg-tile')}>{known?.code ?? item.label.slice(0, 2).toUpperCase()}</span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15px] font-semibold">{item.label}</span>
          {(here || known) && <span className={cn('mt-0.5 block truncate text-[12.5px]', here ? 'font-semibold text-rust' : 'text-soft')}>{here ? "You're on this page" : known?.desc}</span>}
        </span>
        {children.length > 0 && <Chevron size={13} aria-hidden="true" className={here || open ? 'text-rust' : 'text-soft'} />}
      </MenuLink>
      {open && children.length > 0 && <Flyout items={children} all={all} toLeft={toLeft} />}
    </li>
  );
}

function ServicesMenu({ items, all, path }: { items: CmsMenuItem[]; all: CmsMenuItem[]; path: string }) {
  const groupOf = (item: CmsMenuItem) => {
    const index = serviceGroups.findIndex((g) => g.services.some((s) => serviceHref(s) === item.path));
    return index < 0 ? serviceGroups.length - 1 : index;
  };
  return (
    <div>
      <div className="mx-auto grid max-w-[var(--header-width,1440px)] grid-cols-3 gap-6 px-8 pt-6">
        {serviceGroups.map((g, col) => (
          <div key={g.name}>
            <p className="eyebrow mb-2 px-3">{g.name}</p>
            <ul>
              {items.filter((item) => groupOf(item) === col).map((item) => <ServiceRow key={item.id} item={item} all={all} path={path} toLeft={col === 2} />)}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-[var(--header-width,1440px)] px-8 py-5">
        <div className="relative flex items-center justify-between overflow-hidden rounded-2xl bg-orange px-7 py-4">
          <div aria-hidden="true" className="absolute right-0 top-0 h-full w-[150px]">
            <span className="absolute -top-2 right-0 size-[62px] rounded-bl-2xl bg-navy" />
            <span className="absolute right-0 top-[58px] size-[62px] rounded-tl-2xl bg-white/20" />
            <span className="absolute right-[72px] top-[48px] size-[68px] rounded-2xl bg-white/25" />
          </div>
          <div>
            <p className="flex items-center gap-2.5 font-display text-[25px] font-bold leading-tight"><span className="rounded-full bg-navy px-2.5 py-1 font-sans text-[11px] text-white">FREE</span>Labour Code readiness check</p>
            <p className="mt-1 text-[14.5px]">30-minute review of your salary structure and policies with a specialist.</p>
          </div>
          <Link href={READINESS} data-testid="link-menu-readiness" className="btn btn-navy btn-sm relative mr-[160px]">Book now →</Link>
        </div>
      </div>
      <div className="border-t border-line bg-mist">
        <div className="mx-auto flex max-w-[var(--header-width,1440px)] items-center gap-3 px-8 py-3 text-[14px]">
          <span className="text-soft">Who it's for</span>
          <Link href="/foreign-subsidiaries" className="rounded-full bg-navy px-4 py-2 font-semibold text-white hover:bg-steel">Foreign subsidiaries</Link>
          <Link href="/services/compliance-management" className="rounded-full border border-line bg-white px-4 py-2 font-semibold hover:border-navy">Mid-size companies</Link>
          <Link href="/employer-of-record" className="rounded-full bg-cream px-4 py-2 font-semibold hover:bg-[#f8e3c8]">Hiring without an entity</Link>
          <Link href="/contact" className="ulink ml-auto">Talk to a specialist</Link>
          <Link href="/services" className="ml-3 font-semibold underline underline-offset-4" data-testid="link-menu-all-services">View all 21 services →</Link>
        </div>
      </div>
    </div>
  );
}

function CodesMenu({ items }: { items: CmsMenuItem[] }) {
  const codeOf = (item: CmsMenuItem) => codes.find((c) => item.path === `/new-labour-codes#${c.id}`);
  return (
    <div className="mx-auto grid max-w-[var(--header-width,1440px)] grid-cols-[1.9fr_1fr_1fr] gap-8 px-8 py-8">
      <div className="grid grid-cols-2 gap-3">
        {items.filter((item) => codeOf(item)).map((item, i) => (
          <MenuLink key={item.id} item={item} className="tile lift flex gap-3 p-4">
            <span className={cn('font-display text-[27px] font-bold leading-none', i === 1 || i === 2 ? 'text-rust' : 'text-navy')}>0{i + 1}</span>
            <span><span className="block font-display text-[16.5px] font-bold">{item.label}</span><span className="mt-1 block text-[13px] leading-snug text-soft">{codeOf(item)?.menu}</span></span>
          </MenuLink>
        ))}
      </div>
      <div>
        <p className="eyebrow mb-2">Guides</p>
        {items.filter((item) => !codeOf(item)).map((item) => <MenuLink key={item.id} item={item} className="flex justify-between border-b border-line py-3 text-[15px] font-medium hover:text-rust">{item.label}<span aria-hidden="true" className="text-rust">→</span></MenuLink>)}
      </div>
      <Link href={ARTICLE} className="lift rounded-2xl bg-navy p-6 text-white">
        <span className="block font-display text-[60px] font-bold leading-none text-orange">50%</span>
        <span className="mt-3 block font-display text-xl font-bold leading-snug">Check your CTC against the wage rule</span>
        <span className="mt-3 block text-[13.5px] text-ice">Read the worked example →</span>
      </Link>
    </div>
  );
}

function ResourcesMenu({ items, all }: { items: CmsMenuItem[]; all: CmsMenuItem[] }) {
  const row = 'flex justify-between gap-3 border-b border-line/70 py-2.5 text-[15px] font-medium hover:text-rust';
  return (
    <div className="mx-auto grid max-w-[var(--header-width,1440px)] grid-cols-[1fr_1fr_1fr_1.15fr] gap-8 px-8 py-8">
      {items.map((group) => (
        <div key={group.id}>
          <MenuLink item={group} className="eyebrow mb-2 block hover:underline" />
          {childrenOf(all, group.id).map((item) => <MenuLink key={item.id} item={item} className={row}>{item.label}<span aria-hidden="true" className="text-soft">↗</span></MenuLink>)}
        </div>
      ))}
      <div className="col-start-4 row-start-1 rounded-2xl bg-mist p-5">
        <p className="font-display text-[17px] font-bold">Compliance calendar · January</p>
        <ul className="mt-3 space-y-2">
          {januaryDates.map(([d, t]) => <li key={t} className="flex gap-3 rounded-lg bg-white px-3 py-2.5 text-[13.5px]"><b className="w-12 shrink-0 text-rust">{d}</b>{t}</li>)}
        </ul>
        <Link href="/resources" className="mt-3 inline-block text-[13px] font-semibold underline underline-offset-4">All free HR tools</Link>
      </div>
    </div>
  );
}

function AboutMenu({ items }: { items: CmsMenuItem[] }) {
  return (
    <div className="mx-auto grid max-w-[var(--header-width,1440px)] grid-cols-[2.8fr_1fr] gap-4 px-8 py-8">
      <div className="grid grid-cols-3 gap-3">
        {items.map((item) => (
          <MenuLink key={item.id} item={item} className="lift rounded-xl border border-transparent bg-mist px-4 py-4"><span className="block font-display text-[16.5px] font-bold">{item.label}</span><span className="mt-0.5 block text-[13.5px] text-soft">{aboutLinks.find(([, , h]) => h === item.path)?.[1]}</span></MenuLink>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 rounded-2xl bg-navy p-6 text-white">
        {[['4,000+', 'Employers served'], ['10+', 'Years in practice'], ['4.5★', 'Google rating'], ['4', 'Offices']].map(([v, l]) => (
          <div key={l}><p className={cn('font-display text-[28px] font-bold leading-tight', v === '4.5★' && 'text-orange')}>{v}</p><p className="text-[12.5px] text-ice">{l}</p></div>
        ))}
      </div>
    </div>
  );
}

const smallMenuClass = 'drop absolute right-0 top-[calc(100%+10px)] w-[330px] rounded-2xl border border-line bg-white p-2.5 shadow-[0_28px_60px_-20px_rgba(15,42,69,.4)]';

function SmallRow({ code, title, desc, warm }: { code: string; title: string; desc?: string; warm?: boolean }) {
  return (
    <>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-[10px] font-display text-[13px] font-bold', warm ? 'bg-cream text-rust' : 'bg-navy text-white')}>{code}</span>
      <span><span className="block text-[15px] font-semibold">{title}</span>{desc && <span className="block text-[13px] leading-snug text-soft">{desc}</span>}</span>
    </>
  );
}

function LoginMenu({ footer }: { footer: ReactNode }) {
  return (
    <div className={smallMenuClass}>
      {loginLinks.map(([c, t, d, h]) => (
        <Link key={h} href={h} data-testid={`link-menu-${c.toLowerCase()}`} className="flex gap-3.5 rounded-xl p-3 hover:bg-mist"><SmallRow code={c} title={t} desc={d} warm={c === 'ST'} /></Link>
      ))}
      {footer}
    </div>
  );
}

function DropMenu({ items, all }: { items: CmsMenuItem[]; all: CmsMenuItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <ul className={smallMenuClass}>
      {items.map((item) => {
        const known = moreLinks.find(([, , , h]) => h === item.path);
        const children = childrenOf(all, item.id);
        return (
          <li key={item.id} className="relative" onPointerEnter={() => setOpenId(item.id)} onFocus={() => setOpenId(item.id)}>
            <MenuLink item={item} className="flex items-center gap-3.5 rounded-xl p-3 hover:bg-mist">
              <SmallRow code={known?.[0] ?? item.label.slice(0, 2).toUpperCase()} title={item.label} desc={known?.[2]} />
              {children.length > 0 && <ChevronLeft size={13} aria-hidden="true" className="ml-auto text-rust" />}
            </MenuLink>
            {openId === item.id && children.length > 0 && <Flyout items={children} all={all} toLeft />}
          </li>
        );
      })}
    </ul>
  );
}

function DrawerBranch({ item, all, close, level = 0 }: { item: CmsMenuItem; all: CmsMenuItem[]; close: () => void; level?: number }) {
  const [open, setOpen] = useState(level === 0 && item.path === '/services');
  const children = childrenOf(all, item.id);
  const row = level === 0 ? 'py-4 text-[19px] font-semibold' : 'rounded-lg bg-mist px-4 py-3 text-[17px] text-body';
  if (!children.length) {
    return (
      <MenuLink item={item} onClick={close} className={cn('flex items-center justify-between', row, level === 0 ? 'border-b border-line' : 'mb-1.5')}>
        {item.label}{level === 0 && <span aria-hidden="true" className="text-soft">→</span>}
      </MenuLink>
    );
  }
  return (
    <div className={level === 0 ? 'border-b border-line' : 'mb-1.5'}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn('flex w-full items-center justify-between text-left', row)} data-testid={`button-mobile-${item.id}`}>
        {item.label}<span aria-hidden="true" className={cn('text-2xl leading-none', open ? 'text-rust' : 'text-soft')}>{open ? '−' : '+'}</span>
      </button>
      <div className={cn('acc', open && 'open')}>
        <div><div className={cn(level === 0 ? 'pb-4' : 'ml-3 mt-1.5')}>{children.map((child) => <DrawerBranch key={child.id} item={child} all={all} close={close} level={level + 1} />)}</div></div>
      </div>
    </div>
  );
}

function Drawer({ close }: { close: () => void }) {
  const items = useSiteMenu('mobile');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    node?.querySelector<HTMLElement>('button')?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !node) return;
      const f = [...node.querySelectorAll<HTMLElement>('a,button')].filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0])?.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', trap); previous?.focus({ preventScroll: true }); };
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Menu" className="drop fixed inset-0 z-[70] flex h-[100dvh] flex-col bg-white xl:hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <Link href="/" onClick={close} aria-label="Labour Code Advisor home"><Logo /></Link>
        <button type="button" aria-label="Close menu" data-testid="button-close-menu" onClick={close} className="grid size-12 place-items-center rounded-xl bg-navy text-white"><X size={20} /></button>
      </div>
      <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-3">
        {childrenOf(items, null).map((item) => <DrawerBranch key={item.id} item={item} all={items} close={close} />)}
      </nav>
      <div className="border-t border-line px-5 py-4">
        <Link href="/contact" onClick={close} className="btn btn-orange w-full">Book a consultation</Link>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Link href="/sign-in?role=client" onClick={close} className="btn border-line">Client login</Link>
          <Link href="/sign-in?role=staff" onClick={close} className="btn border-line">Staff login</Link>
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const [path] = useLocation();
  const { phone, phoneHref } = useSiteSettings();
  const menu = useSiteMenu('header');
  const [open, setOpen] = useState<MenuId | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hovering = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); setDrawer(false); } };
    const onNavigate = () => setOpen(null);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pushState', onNavigate);
    window.addEventListener('popstate', onNavigate);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pushState', onNavigate);
      window.removeEventListener('popstate', onNavigate);
    };
  }, []);

  const enter = (id: MenuId | null) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    hovering.current = !!id;
    timer.current = window.setTimeout(() => setOpen(id), open ? 60 : 110);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    hovering.current = false;
    timer.current = window.setTimeout(() => setOpen(null), 200);
  };
  const keep = () => window.clearTimeout(timer.current);
  const click = (id: MenuId) => () => { keep(); setOpen((o) => (o === id && !hovering.current ? null : id)); };

  const trigger = (id: MenuId) => ({
    type: 'button' as const, 'aria-expanded': open === id, 'data-testid': `button-menu-${id}`, onClick: click(id), onPointerEnter: enter(id),
  });

  const openItem = menu.find((item) => item.id === open);
  const panelItems = openItem ? childrenOf(menu, openItem.id) : [];
  const openPanel = openItem?.path && panelItems.length ? panels[openItem.path] : undefined;

  return (
    <>
      <a href="#main" className="sr-only z-[90] rounded-lg bg-white p-3 font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div className="hidden bg-navy text-[13px] text-white md:block">
        <div className="mx-auto flex min-h-[33px] max-w-[var(--header-width,1440px)] items-center gap-5 px-8">
          <a href={phoneHref} className="hover:underline">{phone}</a>
          <a href={`mailto:${EMAIL}`} className="hover:underline">{EMAIL}</a>
          <Link href={READINESS} className="font-semibold text-orange hover:underline" data-testid="link-topbar-readiness">New Labour Codes are in force – get a free readiness check →</Link>
          <span className="ml-auto hidden lg:inline">EN · <span lang="ja">日本語</span></span>
          <Link href="/resources" className="ml-auto hover:underline lg:ml-0">Free HR tools</Link>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-line bg-white" onPointerLeave={leave} onBlur={(e) => { if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(null); }}>
        <div className="mx-auto flex h-[68px] max-w-[var(--header-width,1440px)] items-center justify-between gap-4 px-5 md:px-8">
          <Link href="/" aria-label="Labour Code Advisor home" data-testid="link-home"><Logo /></Link>
          <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
            {childrenOf(menu, null).map((item) => {
              const children = childrenOf(menu, item.id);
              const panel = item.path ? panels[item.path] : undefined;
              const active = item.path
                ? path === item.path || (item.path !== '/' && path.startsWith(`${item.path}/`))
                : children.some((child) => child.path === path);
              const cls = cn('flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[14.5px] font-medium transition-colors hover:bg-cream', (active || open === item.id) && 'bg-cream font-semibold');
              if (!children.length) return <MenuLink key={item.id} item={item} onPointerEnter={enter(null)} aria-current={active ? 'page' : undefined} className={cls} />;
              return (
                <div key={item.id} className="relative">
                  <button {...trigger(item.id)} className={cls}>{item.label}<ChevronDown size={13} className={cn('transition-transform', open === item.id && 'rotate-180')} /></button>
                  {!panel && open === item.id && <div onPointerEnter={keep}><DropMenu items={children} all={menu} /></div>}
                </div>
              );
            })}
          </nav>
          <div className="flex items-center gap-2.5">
            <div className="relative hidden xl:block">
              <button {...trigger('login')} className="flex h-11 items-center gap-2 rounded-xl border border-line px-4 text-[14.5px] font-semibold hover:border-navy"><User size={15} />Log in<ChevronDown size={13} className={cn('transition-transform', open === 'login' && 'rotate-180')} /></button>
              {open === 'login' && (
                <div onPointerEnter={keep}><LoginMenu footer={<p className="border-t border-line px-3 pb-1.5 pt-3 text-[13px] text-soft">New client? <Link href="/contact?topic=Portal%20access" className="ulink">Request portal access</Link></p>} /></div>
              )}
            </div>
            <button type="button" aria-label="Search" data-testid="button-search" onClick={() => { setOpen(null); setSearch(true); }} className="grid size-11 place-items-center rounded-xl border border-line hover:border-navy"><Search size={16} /></button>
            <Link href="/contact" data-testid="link-header-book" className="btn btn-orange btn-sm hidden md:inline-flex">Book a consultation</Link>
            <button type="button" aria-label="Open menu" aria-expanded={drawer} data-testid="button-open-menu" onClick={() => setDrawer(true)} className="grid size-11 place-items-center rounded-xl border border-line xl:hidden"><Menu size={19} /></button>
          </div>
        </div>
        {openPanel && (
          <div key={open} onPointerEnter={keep} className="drop absolute inset-x-0 top-full hidden max-h-[calc(100dvh-72px)] overflow-y-auto overflow-x-hidden border-t border-line bg-white shadow-[0_40px_60px_-30px_rgba(15,42,69,.45)] xl:block">
            {openPanel === 'services' && <ServicesMenu items={panelItems} all={menu} path={path} />}
            {openPanel === 'codes' && <CodesMenu items={panelItems} />}
            {openPanel === 'resources' && <ResourcesMenu items={panelItems} all={menu} />}
            {openPanel === 'about' && <AboutMenu items={panelItems} />}
          </div>
        )}
      </header>
      {drawer && <Drawer close={() => setDrawer(false)} />}
      <SearchDialog open={search} onOpenChange={setSearch} />
    </>
  );
}
