import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Plus, X } from 'lucide-react';
import {
  getGetPublishedCmsMenuQueryKey, getListCmsMenusQueryKey, useListCmsMenus, usePublishCmsMenu, useUpdateCmsMenu,
  type CmsMenuItem,
} from '@workspace/api-client-react';
import { Logo } from '@/components/header';
import { childrenOf, type MenuPlacement } from '@/lib/menu';
import { allServices, serviceHref } from '@/data/site';
import { cn } from '@/lib/utils';

const MAX_DEPTH = 5;
const placements: MenuPlacement[] = ['header', 'footer', 'mobile'];
const kindLabels = { link: 'Link', dropdown: 'Dropdown', mega_menu: 'Mega menu' } as const;
const kindClass = { link: 'bg-[#eef1f4] text-[#526779]', dropdown: 'bg-cream text-rust', mega_menu: 'bg-navy text-white' } as const;
const knownPages = [...new Set([
  '/', '/services', '/new-labour-codes', '/resources', '/insights', '/about', '/contact',
  '/employer-of-record', '/foreign-subsidiaries', ...allServices.map(serviceHref),
])];

const subtree = (items: CmsMenuItem[], id: string): string[] => [id, ...childrenOf(items, id).flatMap((child) => subtree(items, child.id))];
const ancestors = (items: CmsMenuItem[], id: string | null): CmsMenuItem[] => {
  const node = items.find((item) => item.id === id);
  return node ? [...ancestors(items, node.parentId), node] : [];
};

function Preview({ items, selected, onSelect }: { items: CmsMenuItem[]; selected: string | null; onSelect: (id: string) => void }) {
  const trail = ancestors(items, selected);
  const columns = trail.filter((node) => childrenOf(items, node.id).length);
  const inTrail = (id: string) => trail.some((node) => node.id === id);
  return (
    <section className="owner-panel mb-4 overflow-x-auto p-4" data-testid="menu-preview">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#788794]">Live preview</p>
      <div className="mt-2 flex min-w-max items-center gap-1 rounded-lg border border-[#edf0f2] px-3 py-2">
        <span className="mr-4 origin-left scale-75"><Logo /></span>
        {childrenOf(items, null).map((item) => (
          <button key={item.id} type="button" onClick={() => onSelect(item.id)} className={cn('rounded-lg px-2.5 py-1.5 text-[12px] font-medium', inTrail(item.id) && 'bg-cream font-bold')}>
            {item.label || 'Untitled'}{childrenOf(items, item.id).length ? ' ▾' : ''}
          </button>
        ))}
      </div>
      {columns.length > 0 && (
        <div className="mt-2 flex items-start gap-2">
          {columns.map((node) => (
            <div key={node.id} className="drop w-[200px] shrink-0 rounded-xl border border-line bg-white p-2 shadow-lg">
              <p className="px-2 pb-1 text-[11px] font-bold text-rust">{node.label}</p>
              <div className="max-h-[220px] overflow-y-auto">
                {childrenOf(items, node.id).map((child) => (
                  <button key={child.id} type="button" onClick={() => onSelect(child.id)} className={cn('flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12px]', inTrail(child.id) && 'bg-cream font-bold')}>
                    {child.label || 'Untitled'}{childrenOf(items, child.id).length > 0 && <ChevronRight size={12} />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function MenuEditor({ readOnly = false }: { readOnly?: boolean }) {
  const query = useListCmsMenus();
  const queryClient = useQueryClient();
  const save = useUpdateCmsMenu();
  const publish = usePublishCmsMenu();
  const [placement, setPlacement] = useState<MenuPlacement>('header');
  const [draft, setDraft] = useState<CmsMenuItem[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

  const menu = query.data?.find((entry) => entry.placement === placement);
  const items = draft ?? menu?.items ?? [];
  const current = items.find((item) => item.id === selected);
  const dirty = !!menu && !!draft && JSON.stringify(draft) !== JSON.stringify(menu.items);
  const unnamed = items.some((item) => !item.label.trim());

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: getListCmsMenusQueryKey() });
    await queryClient.invalidateQueries({ queryKey: getGetPublishedCmsMenuQueryKey(placement) });
  };
  const update = (id: string, changes: Partial<CmsMenuItem>) => setDraft(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  const select = (id: string) => {
    setSelected(id);
    setOpen((previous) => new Set([...previous, ...ancestors(items, id).map((node) => node.id)]));
  };
  const toggle = (id: string) => setOpen((previous) => {
    const next = new Set(previous);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const add = (parentId: string | null) => {
    const id = `item-${crypto.randomUUID()}`;
    const position = Math.max(-1, ...childrenOf(items, parentId).map((item) => item.position)) + 1;
    setDraft([...items, { id, parentId, label: 'New item', path: null, kind: 'link', opensNewTab: false, position }]);
    if (parentId) setOpen((previous) => new Set([...previous, parentId]));
    setSelected(id);
  };
  const move = (item: CmsMenuItem, delta: number) => {
    const siblings = childrenOf(items, item.parentId);
    const from = siblings.findIndex((sibling) => sibling.id === item.id);
    const to = from + delta;
    if (to < 0 || to >= siblings.length) return;
    [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
    const positions = new Map(siblings.map((sibling, index) => [sibling.id, index]));
    setDraft(items.map((entry) => ({ ...entry, position: positions.get(entry.id) ?? entry.position })));
  };
  const remove = (item: CmsMenuItem) => {
    const ids = new Set(subtree(items, item.id));
    if (ids.size > 1 && !window.confirm(`Remove "${item.label}" and its ${ids.size - 1} submenu items from the draft?`)) return;
    setDraft(items.filter((entry) => !ids.has(entry.id)));
    if (selected && ids.has(selected)) setSelected(null);
  };
  const switchTo = (next: MenuPlacement) => {
    if (next === placement || (dirty && !window.confirm('Discard your unsaved menu changes?'))) return;
    setPlacement(next);
    setDraft(null);
    setSelected(null);
    setOpen(new Set());
    save.reset();
    publish.reset();
  };

  const rows = (parentId: string | null, depth: number) => childrenOf(items, parentId).map((item, index, siblings) => {
    const children = childrenOf(items, item.id);
    const expanded = open.has(item.id);
    return (
      <li key={item.id}>
        <div className={cn('mb-1.5 flex flex-wrap items-center gap-2 rounded-lg border p-2', selected === item.id ? 'border-orange bg-cream' : 'border-[#e6eaed] bg-white')} data-testid={`menu-item-${item.id}`}>
          <button type="button" aria-label={`${expanded ? 'Collapse' : 'Expand'} ${item.label}`} aria-expanded={expanded} disabled={!children.length} onClick={() => toggle(item.id)} className="grid size-6 place-items-center disabled:opacity-25" data-testid={`button-toggle-${item.id}`}>
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </button>
          <button type="button" onClick={() => select(item.id)} className="min-w-[140px] flex-1 text-left" data-testid={`button-edit-${item.id}`}>
            <span className="flex flex-wrap items-center gap-2 text-xs font-bold">{item.label || 'Untitled'}{depth === 1 && <span className={cn('rounded px-1.5 py-0.5 text-[9px]', kindClass[item.kind])}>{kindLabels[item.kind]}</span>}</span>
            <span className="block break-all text-[10px] text-[#788794]">{item.path || 'No page (opens submenu)'}</span>
          </button>
          {!readOnly && (
            <div className="flex gap-1">
              <button type="button" className="owner-button" aria-label={`Move ${item.label} up`} disabled={index === 0} onClick={() => move(item, -1)} data-testid={`button-up-${item.id}`}><ArrowUp size={12} /></button>
              <button type="button" className="owner-button" aria-label={`Move ${item.label} down`} disabled={index === siblings.length - 1} onClick={() => move(item, 1)} data-testid={`button-down-${item.id}`}><ArrowDown size={12} /></button>
              <button type="button" className="owner-button" disabled={depth >= MAX_DEPTH} onClick={() => add(item.id)} data-testid={`button-submenu-${item.id}`}><Plus size={12} />Submenu</button>
              <button type="button" className="owner-button text-[#9b4236]" aria-label={`Remove ${item.label}`} onClick={() => remove(item)} data-testid={`button-remove-${item.id}`}><X size={12} /></button>
            </div>
          )}
        </div>
        {expanded && children.length > 0 && <ul className="ml-4">{rows(item.id, depth + 1)}</ul>}
      </li>
    );
  });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#788794]">Website CMS</p>
          <h1 className="text-[26px] font-bold">Menus</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {menu?.publishedAt && <span className="text-[11px] text-[#788794]" data-testid="text-published-date">{menu.status === 'draft' ? 'Unpublished draft · last published' : 'Published'} {new Date(menu.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
          {!readOnly && (
            <>
              <button type="button" className="owner-button" disabled={!dirty || unnamed || save.isPending} onClick={() => save.mutate({ placement, data: { items } }, { onSuccess: async () => { await refresh(); setDraft(null); } })} data-testid="button-save-menu">Save draft</button>
              <button type="button" className="owner-button owner-button-primary" disabled={!menu || dirty || menu.status === 'published' || publish.isPending} onClick={() => publish.mutate({ placement }, { onSuccess: refresh })} data-testid="button-publish-menu"><Check size={13} />Publish menu</button>
            </>
          )}
        </div>
      </div>
      {(save.isError || publish.isError) && <p role="alert" className="mb-3 text-xs text-red-700">That did not work. Check that each link starts with / or https:// and try again.</p>}
      <div className="mb-4 flex gap-4 border-b border-[#dce3e7]" role="tablist">
        {placements.map((entry) => <button key={entry} type="button" role="tab" aria-selected={placement === entry} onClick={() => switchTo(entry)} className={cn('-mb-px border-b-2 px-1 py-2 text-xs font-bold capitalize', placement === entry ? 'border-orange' : 'border-transparent text-[#788794]')} data-testid={`tab-menu-${entry}`}>{entry} menu</button>)}
      </div>
      {query.isLoading ? <p role="status" className="owner-panel p-5 text-xs">Loading menus…</p> : query.isError || !menu ? (
        <p role="alert" className="owner-panel p-5 text-xs">Menus could not be loaded. <button type="button" className="font-bold underline" onClick={() => void query.refetch()}>Try again</button></p>
      ) : (
        <>
          <Preview items={items} selected={selected} onSelect={select} />
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
            <section className="owner-panel p-4">
              <div className="mb-3 flex flex-wrap justify-between gap-2">
                <h2 className="text-sm font-bold">Menu structure</h2>
                <p className="text-[10px] text-[#788794]">Up to {MAX_DEPTH} levels · + Submenu adds a level inside any item</p>
              </div>
              <ul>{rows(null, 1)}</ul>
              {!readOnly && <button type="button" className="owner-button mt-1 w-full border-dashed" onClick={() => add(null)} data-testid="button-add-menu-item"><Plus size={13} />Add menu item</button>}
            </section>
            <aside className="owner-panel sticky top-4 p-4">
              {!current ? <p className="text-xs text-[#788794]">Choose an item to edit its label and link.</p> : (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold">Edit {current.parentId ? 'submenu' : 'menu'} item</h2>
                  <label className="block text-[10px] font-bold">Label
                    <input className="owner-field mt-1" maxLength={80} disabled={readOnly} value={current.label} onChange={(e) => update(current.id, { label: e.target.value })} data-testid="input-menu-label" />
                  </label>
                  <label className="block text-[10px] font-bold">Links to
                    <input className="owner-field mt-1" list="menu-pages" disabled={readOnly} value={current.path ?? ''} placeholder="/page or https://…" onChange={(e) => update(current.id, { path: e.target.value.trim() || null })} data-testid="input-menu-path" />
                    <datalist id="menu-pages">{knownPages.map((page) => <option key={page} value={page} />)}</datalist>
                  </label>
                  {!current.parentId && (
                    <label className="block text-[10px] font-bold">Type
                      <select className="owner-field mt-1" disabled={readOnly} value={current.kind} onChange={(e) => update(current.id, { kind: e.target.value as CmsMenuItem['kind'] })} data-testid="select-menu-kind">
                        {Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                  )}
                  <label className="flex items-center gap-2 text-xs"><input type="checkbox" disabled={readOnly} checked={current.opensNewTab} onChange={(e) => update(current.id, { opensNewTab: e.target.checked })} data-testid="toggle-menu-new-tab" />Open in a new tab</label>
                  <p className="text-[10px] text-[#788794]">Changes appear on the website after you save the draft and publish.</p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </>
  );
}
