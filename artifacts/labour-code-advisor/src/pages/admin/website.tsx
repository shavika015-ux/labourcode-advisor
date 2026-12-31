import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetCmsPageQueryKey, getListAdminRecordsQueryKey, getListCmsPagesQueryKey,
  useCreateCmsPage, useDeleteAdminRecord, useDeleteCmsPage, useGetCmsPage, useListAdminRecords, useListCmsMenus, useListCmsPages, useUpdateCmsMenu, useUpdateCmsPage,
  type CmsPage,
} from '@workspace/api-client-react';
import { DESIGN_PREFIX } from '@/lib/design-content';
import { Builder } from './builder';
import { ConfigEditor } from './config';
import { newSection, type Type } from './editor-common';
import { cn } from '@/lib/utils';
import { stamp, useSave } from '../staff/data';
import { Chip, Nothing, Pill, Title } from '../staff/ui';
import { Modal, label, useTeam } from './common';

const STARTERS: Record<string, [string, string, Type[]]> = {
  blank: ['Blank page', 'Start empty', []], service: ['Service page', 'Hero, cards, FAQs', ['hero', 'cards', 'faq']], landing: ['Landing page', 'Slider, CTA', ['slider', 'cta']],
};
const slugify = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Pages that have their own design in the website code. */
export const hasOwnDesign = (page: CmsPage) => page.settings?.source === 'existing_site' && (!page.sections.length || page.sections.some((s) => s.id.startsWith(DESIGN_PREFIX)));
const TEMPLATES: Record<string, string> = { home: 'Home', 'service-index': 'Hub', 'resource-index': 'Hub', 'article-index': 'Blog', landing: 'Hub', article: 'Article', service: 'Service', company: 'Full width', contact: 'Full width', standard: 'Full width', checkout: 'Checkout' };

/** Where each page sits in the header or footer menu. */
function useMenuPlaces() {
  const menus = useListCmsMenus().data ?? [];
  return (path: string) => {
    if (path === '/') return 'Logo';
    for (const placement of ['header', 'footer']) {
      const items = menus.find((m) => m.placement === placement)?.items ?? [];
      const found = items.find((i) => i.path === path);
      if (found) {
        const parent = items.find((i) => i.id === found.parentId);
        return placement === 'footer' ? 'Footer' : parent ? `Header › ${parent.label}` : 'Header';
      }
    }
    return '—';
  };
}

export function PageList({ mode = 'pages', readOnly }: { mode?: 'pages' | 'service' | 'insights'; readOnly: boolean }) {
  const query = useListCmsPages();
  const { nameOf } = useTeam();
  const create = useCreateCmsPage();
  const remove = useDeleteCmsPage();
  const client = useQueryClient();
  const [, go] = useLocation();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<{ title: string; parent: string; starter: string; template: string; menu: boolean } | null>(null);
  const [services, setServices] = useState(false);
  const places = useMenuPlaces();
  const menus = useListCmsMenus().data ?? [];
  const updateMenu = useUpdateCmsMenu();
  const all = (query.data ?? []).filter((p) => mode === 'service' ? p.category === 'service' : mode === 'insights' ? p.category === 'insight' : true).sort((a, b) => a.id - b.id);
  const matches = all.filter((p) => (!status || p.status === status) && `${p.title} ${p.path}`.toLowerCase().includes(search.toLowerCase()));
  // Service pages sit folded under All services, as in the design.
  const children = matches.filter((p) => p.path.startsWith('/services/'));
  const fold = mode === 'pages' && !search && !status;
  const shown = fold ? matches.filter((p) => !p.path.startsWith('/services/')).flatMap((p) => (p.path === '/services' && services ? [p, ...children] : [p])) : matches;
  const parent = mode === 'service' ? '/services' : mode === 'insights' ? '/insights' : form?.parent ?? '';
  const path = `${parent}/${slugify(form?.title ?? '')}`;
  const title = mode === 'service' ? 'Service pages' : mode === 'insights' ? 'Insights' : 'Pages';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const slug = slugify(form!.title);
    if (!slug) return window.alert('Use a title with English letters or numbers so the page can have a web address.');
    create.mutate({ data: {
      title: form!.title.trim(), path, slug, template: mode === 'insights' ? 'article' : form!.template,
      ...(mode === 'service' ? { category: 'service' } : mode === 'insights' ? { category: 'insight' } : {}),
      sections: (mode === 'insights' ? ['text' as Type] : STARTERS[form!.starter][2]).map(newSection),
    } }, {
      onSuccess: (page) => {
        void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() });
        const header = menus.find((m) => m.placement === 'header')?.items ?? [];
        const under = header.find((i) => i.path === form!.parent && !i.parentId);
        if (form!.menu && mode === 'pages') updateMenu.mutate({ placement: 'header', data: { items: [...header, { id: `page-${page.id}`, parentId: under?.id ?? null, label: page.title.slice(0, 80), path: page.path, kind: 'link', opensNewTab: false, position: header.filter((i) => i.parentId === (under?.id ?? null)).length }] } }, { onError: () => window.alert('The page was created, but it could not be added to the menu.') });
        go(`/portal/admin/cms/pages/${page.id}`);
      },
      onError: () => window.alert('The page could not be created. That address may already exist.'),
    });
  };

  return (
    <>
      <Title title={title} sub={readOnly ? 'View only for your role' : 'Website pages, their status and last change'}>
        <Link href="/portal/admin/cms/menus" className="sw-button">Manage menus</Link>
        {!readOnly && <button type="button" className="sw-button sw-button-primary" onClick={() => setForm({ title: '', parent: '', starter: mode === 'service' ? 'service' : 'blank', template: mode === 'service' ? 'service' : 'standard', menu: false })} data-testid="button-create-cms-page">+ {mode === 'insights' ? 'New article' : 'New page'}</button>}
      </Title>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[['', 'All'], ['published', 'Published'], ['draft', 'Drafts'], ['scheduled', 'Scheduled']].map(([v, n]) => <Pill key={n} active={status === v} onClick={() => setStatus(v)}>{n} ({all.filter((p) => !v || p.status === v).length})</Pill>)}
        <input aria-label="Search pages" className="sw-field !w-56 sm:ml-auto" placeholder="Search pages" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="sw-panel overflow-x-auto">
        <table className="owner-table w-full min-w-[640px]"><thead><tr>{['Page', 'Status', 'Template', 'In menu', 'Last edited', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((p) => {
            const child = fold && p.path.startsWith('/services/');
            return <tr key={p.id}>
              <td className={child ? '!pl-9' : ''}><b>{child ? '— ' : ''}{p.title}</b><span className="block text-[11px] text-[#6b7d8d]">{p.path}</span>
                {fold && p.path === '/services' && !!children.length && <button type="button" className="text-[11px] font-bold text-rust underline" onClick={() => setServices(!services)}>{services ? 'Hide' : 'Show'} the {children.length} service pages</button>}</td>
              <td><Chip tone={p.status === 'published' ? 'green' : p.status === 'draft' ? 'amber' : 'grey'}>{p.status}</Chip></td>
              <td>{TEMPLATES[p.template] ?? p.template}</td>
              <td>{places(p.path)}</td>
              <td>{p.updatedBy !== 'system' ? `${nameOf(p.updatedBy)} · ` : ''}{stamp(p.updatedAt)}</td>
              <td className="whitespace-nowrap text-right">
                <Link href={`/portal/admin/cms/pages/${p.id}`} className={cn('sw-button', hasOwnDesign(p) && '!border-navy !bg-navy !text-white')} data-testid={`link-edit-page-${p.id}`}>{readOnly ? 'View' : hasOwnDesign(p) ? 'Configure' : 'Open builder'}</Link>
                {!readOnly && p.status === 'draft' && !p.publishedAt && <button type="button" className="sw-button ml-1" onClick={() => window.confirm(`Delete “${p.title}”?`) && remove.mutate({ id: p.id }, { onSuccess: () => void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() }) })}>Delete</button>}
              </td>
            </tr>;
          })}</tbody></table>
        {!shown.length && <Nothing>{query.isLoading ? 'Loading pages…' : 'No pages in this view.'}</Nothing>}
      </div>
      {form && (
        <Modal title={mode === 'insights' ? 'New article' : 'Create a new page'} onClose={() => setForm(null)}>
          <form onSubmit={submit} className="grid gap-3">
            <label className={label}>Page title<input required className="sw-field mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="input-cms-title" /></label>
            <p className="rounded-lg bg-[#f3f5f7] p-2 text-[12px]">labourcodeadvisor.com{path}</p>
            {mode === 'pages' && <div className="grid grid-cols-2 gap-3">
              <label className={label}>Parent page<select className="sw-field mt-1" value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })}><option value="">None</option><option value="/services">Services</option><option value="/resources">Resources</option><option value="/about">About</option></select></label>
              <label className={label}>Template<select className="sw-field mt-1" value={form.template} onChange={(e) => setForm({ ...form, template: e.target.value })}>{[['standard', 'Full width'], ['service', 'Service'], ['landing', 'Hub']].map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
            </div>}
            {mode !== 'insights' && <div><p className={label}>Start from</p><div className="mt-1 grid grid-cols-3 gap-2">{Object.entries(STARTERS).map(([key, [name, note]]) => <button key={key} type="button" aria-pressed={form.starter === key} onClick={() => setForm({ ...form, starter: key })} className={cn('rounded-xl border-2 p-3 text-left text-[12px] font-bold', form.starter === key ? 'border-orange bg-[#fdf1e2]' : 'border-[#e3e8ec]')}>{name}<span className="block text-[11px] font-normal text-[#6b7d8d]">{note}</span></button>)}</div></div>}
            {mode === 'pages' && <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={form.menu} onChange={(e) => setForm({ ...form, menu: e.target.checked })} />Add to the header menu{form.parent && ` under ${form.parent.slice(1).replace(/^./, (c) => c.toUpperCase())}`} (draft until you publish the menu)</label>}
            <p className="text-[11.5px] text-[#6b7d8d]">The page is created as a draft. Nothing goes live until you publish it.</p>
            <button type="submit" className="sw-button sw-button-primary" disabled={create.isPending} data-testid="button-save-cms-page">Create draft & open builder</button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function PageEditor({ id, readOnly }: { id: number; readOnly: boolean }) {
  const query = useGetCmsPage(id, { query: { queryKey: getGetCmsPageQueryKey(id), refetchOnWindowFocus: false, refetchOnMount: 'always' } });
  if (!query.data || !query.isFetchedAfterMount) return <p role={query.isError ? 'alert' : 'status'} className="sw-panel p-6 text-sm">{query.isError ? 'This page could not be loaded.' : 'Loading page…'}</p>;
  return hasOwnDesign(query.data) ? <ConfigEditor key={id} initial={query.data} readOnly={readOnly} /> : <Builder key={id} initial={query.data} readOnly={readOnly} />;
}

/** Page Configuration opens on the Home page; other pages are picked from its top bar. */
export function PageConfiguration({ readOnly }: { readOnly: boolean }) {
  const home = useListCmsPages().data?.find((p) => p.path === '/');
  return home ? <PageEditor id={home.id} readOnly={readOnly} /> : <p role="status" className="sw-panel p-6 text-sm">Loading page…</p>;
}

export function Seo({ readOnly }: { readOnly: boolean }) {
  const pages = [...(useListCmsPages().data ?? [])].sort((a, b) => a.id - b.id);
  const redirects = useListAdminRecords({ kind: 'redirect' }).data ?? [];
  const update = useUpdateCmsPage();
  const remove = useDeleteAdminRecord();
  const save = useSave();
  const client = useQueryClient();
  const [selected, setSelected] = useState(0);
  const [draft, setDraft] = useState<{ id: number; title: string; description: string } | null>(null);
  const [redirect, setRedirect] = useState({ from: '', to: '' });
  const page = pages.find((p) => p.id === selected) ?? pages[0];
  const value = page && (draft?.id === page.id ? draft : { id: page.id, title: page.seoTitle ?? '', description: page.seoDescription ?? '' });
  const health = (p: CmsPage): [string, 'green' | 'amber' | 'grey'] => hasOwnDesign(p) && !p.seoTitle ? ['Built in', 'grey'] : !p.seoTitle?.trim() || !p.seoDescription?.trim() ? ['Needs text', 'amber'] : p.seoTitle.length > 60 || p.seoDescription.length > 160 ? ['Too long', 'amber'] : ['Good', 'green'];
  const reload = () => client.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: 'redirect' }) });
  const addRedirect = (event: FormEvent) => {
    event.preventDefault();
    const { from, to } = redirect;
    if (![from, to].every((v) => /^\/(?!\/)\S*$/.test(v)) || from === to || /^\/(portal|sign-in|api)?$/.test(from) || /^\/(portal|sign-in|api)\//.test(from)) return window.alert('Use two different addresses on this website, such as /old-page and /new-page.');
    save.add({ kind: 'redirect', title: from, status: 'active', data: { from, to } }, () => setRedirect({ from: '', to: '' }));
  };
  return (
    <>
      <Title title="SEO & redirects" sub="How pages appear in Google, and where old addresses go" />
      <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
        <ul className="sw-panel max-h-[460px] overflow-y-auto">{pages.map((p) => <li key={p.id}><button type="button" onClick={() => setSelected(p.id)} className={cn('flex w-full items-center justify-between gap-2 border-b border-[#edf0f2] px-3 py-2 text-left text-[12px]', page?.id === p.id && 'bg-[#fdf1e2]')}><span className="min-w-0"><b className="block truncate text-navy">{p.title}</b><span className="block truncate text-[11px] text-[#6b7d8d]">{p.path}</span></span><Chip tone={health(p)[1]}>{health(p)[0]}</Chip></button></li>)}</ul>
        {page && value && (
          <section className="sw-panel space-y-3 p-4">
            <h2 className="text-[15px] font-bold text-navy">{page.title}</h2>
            {hasOwnDesign(page) && <p className="rounded-lg bg-[#fff8eb] p-3 text-[12px] text-[#845d27]">This page has built-in Google text. Fill these in only to replace it, then publish from <Link href={`/portal/admin/cms/pages/${page.id}`} className="font-bold underline">Page Configuration</Link>.</p>}
            <fieldset disabled={readOnly} className="space-y-3">
              <label className={label}>Google title<input className="sw-field mt-1" value={value.title} onChange={(e) => setDraft({ ...value, title: e.target.value })} /><span className="font-normal text-[#6b7d8d]">{value.title.length} of 60 characters</span></label>
              <label className={label}>Google description<textarea className="sw-field mt-1 min-h-20" value={value.description} onChange={(e) => setDraft({ ...value, description: e.target.value })} /><span className="font-normal text-[#6b7d8d]">{value.description.length} of 160 characters</span></label>
            </fieldset>
            <div className="rounded-lg border border-[#edf0f2] p-3"><p className="text-[11px] text-[#1f7a45]">labourcodeadvisor.com{page.path}</p><p className="text-[15px] text-[#1a0dab]">{value.title || page.title}</p><p className="text-[12px] text-[#4b5f73]">{value.description || 'No description yet.'}</p></div>
            {!readOnly && <><button type="button" className="sw-button sw-button-primary" disabled={update.isPending || !draft} onClick={() => update.mutate({ id: page.id, data: { seoTitle: value.title, seoDescription: value.description } }, { onSuccess: () => { setDraft(null); void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() }); void client.invalidateQueries({ queryKey: getGetCmsPageQueryKey(page.id) }); } })}>Save changes</button><p className="text-[11.5px] text-[#6b7d8d]">Saved as a draft. Publish the page to make it live.</p></>}
          </section>
        )}
      </div>
      <section className="sw-panel mt-4 p-4">
        <h2 className="text-[15px] font-bold text-navy">Redirects</h2><p className="text-[12px] text-[#6b7d8d]">Sends visitors from an old address on this website to the right page.</p>
        <ul className="mt-2 divide-y divide-[#edf0f2]">{redirects.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-3 py-2 text-[12.5px]"><b>{String(r.data.from ?? r.title)}</b><span aria-hidden="true">→</span><span className="flex-1">{String(r.data.to ?? '')}</span>{!readOnly && <button type="button" className="sw-button" onClick={() => window.confirm('Delete this redirect?') && remove.mutate({ id: r.id }, { onSuccess: () => void reload() })}>Delete</button>}</li>)}</ul>
        {!redirects.length && <Nothing>No redirects yet.</Nothing>}
        {!readOnly && <form onSubmit={addRedirect} className="mt-3 flex flex-wrap items-end gap-2"><label className={label}>Old address<input required className="sw-field mt-1" placeholder="/old-page" value={redirect.from} onChange={(e) => setRedirect({ ...redirect, from: e.target.value })} data-testid="input-redirect-from" /></label><label className={label}>New address<input required className="sw-field mt-1" placeholder="/new-page" value={redirect.to} onChange={(e) => setRedirect({ ...redirect, to: e.target.value })} data-testid="input-redirect-to" /></label><button type="submit" className="sw-button sw-button-primary" disabled={save.busy}>Add redirect</button></form>}
      </section>
    </>
  );
}
