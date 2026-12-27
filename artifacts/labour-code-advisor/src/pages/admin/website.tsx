import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetCmsPageQueryKey, getGetPublishedCmsPageQueryKey, getListAdminRecordsQueryKey, getListCmsPagesQueryKey,
  useCreateCmsPage, useDeleteAdminRecord, useDeleteCmsPage, useGetCmsPage, useListAdminRecords, useListCmsPages, usePublishCmsPage, useUpdateCmsPage,
  type CmsPage, type CmsSection,
} from '@workspace/api-client-react';
import { CmsSectionBody } from '@/pages/cms-public-snapshot';
import { cn } from '@/lib/utils';
import { stamp, useSave } from '../staff/data';
import { Chip, Nothing, Pill, Title } from '../staff/ui';
import { Modal, label, useTeam } from './common';

type Type = CmsSection['type'];
const WIDGETS: [Type, string, string][] = [
  ['slider', 'Slider', 'Rotating banner slides'], ['hero', 'Heading', 'Title, text and button'], ['text', 'Text', 'A paragraph of copy'], ['cards', 'Cards', 'Grid of cards'],
  ['list', 'List', 'Ticks and bullets'], ['table', 'Table', 'Rows and columns'], ['cta', 'Call to action', 'Banner with button'], ['image', 'Image', 'From a web address'],
  ['faq', 'FAQs', 'Questions and answers'], ['stats', 'Key numbers', 'Numbers with labels'],
];
const widgetName = (type: Type) => WIDGETS.find(([t]) => t === type)?.[1] ?? type;
const ITEMS: Partial<Record<Type, [string, string][]>> = {
  slider: [['title', 'Title'], ['body', 'Subtitle']], cards: [['title', 'Title'], ['body', 'Text']], faq: [['question', 'Question'], ['answer', 'Answer']], stats: [['value', 'Number'], ['label', 'Label']],
};
const FIELDS: Partial<Record<Type, [string, string][]>> = {
  hero: [['heading', 'Heading'], ['subheading', 'Subheading'], ['body', 'Text'], ['label', 'Button text'], ['path', 'Button opens (page address)']],
  text: [['body', 'Text']], cta: [['heading', 'Heading'], ['body', 'Text'], ['label', 'Button text'], ['path', 'Button opens (page address)']],
  image: [['src', 'Image address (https://…)'], ['alt', 'Describe the image'], ['caption', 'Caption']],
};
const STARTERS: Record<string, [string, string, Type[]]> = {
  blank: ['Blank page', 'Start empty', []], service: ['Service page', 'Heading, cards, FAQs', ['hero', 'cards', 'faq']], landing: ['Landing page', 'Slider, call to action', ['slider', 'cta']],
};
const newSection = (type: Type): CmsSection => ({ id: `section-${crypto.randomUUID()}`, type, title: widgetName(type), enabled: true, content: {} });
const slugify = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Pages that already have their own design in the website code. */
const hasOwnDesign = (page: CmsPage) => page.category === 'Existing website' || (page.category === 'service' && !page.sections.length);
const hasContent = (v: unknown): boolean => typeof v === 'string' ? v.trim() !== '' : typeof v === 'number' ? true : Array.isArray(v) ? v.some(hasContent) : Boolean(v && typeof v === 'object' && Object.values(v).some(hasContent));

export function PageList({ mode = 'pages', readOnly }: { mode?: 'pages' | 'service' | 'insights'; readOnly: boolean }) {
  const query = useListCmsPages();
  const { nameOf } = useTeam();
  const create = useCreateCmsPage();
  const remove = useDeleteCmsPage();
  const client = useQueryClient();
  const [, go] = useLocation();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<{ title: string; parent: string; starter: string } | null>(null);
  const all = (query.data ?? []).filter((p) => mode === 'service' ? p.category === 'service' : mode === 'insights' ? p.category === 'insight' : true).sort((a, b) => a.id - b.id);
  const shown = all.filter((p) => (!status || p.status === status) && `${p.title} ${p.path}`.toLowerCase().includes(search.toLowerCase()));
  const parent = mode === 'service' ? '/services' : mode === 'insights' ? '/insights' : form?.parent ?? '';
  const path = `${parent}/${slugify(form?.title ?? '')}`;
  const title = mode === 'service' ? 'Service pages' : mode === 'insights' ? 'Insights' : 'Pages';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const slug = slugify(form!.title);
    if (!slug) return window.alert('Use a title with English letters or numbers so the page can have a web address.');
    create.mutate({ data: {
      title: form!.title.trim(), path, slug, template: mode === 'insights' ? 'article' : form!.starter === 'blank' ? 'standard' : form!.starter,
      ...(mode === 'service' ? { category: 'service' } : mode === 'insights' ? { category: 'insight' } : {}),
      sections: (mode === 'insights' ? ['text' as Type] : STARTERS[form!.starter][2]).map(newSection),
    } }, {
      onSuccess: (page) => { void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() }); go(`/portal/admin/cms/pages/${page.id}`); },
      onError: () => window.alert('The page could not be created. That address may already exist.'),
    });
  };

  return (
    <>
      <Title title={title} sub={readOnly ? 'View only for your role' : 'Website pages, their status and last change'}>
        <Link href="/portal/admin/cms/menus" className="sw-button">Manage menus</Link>
        {!readOnly && <button type="button" className="sw-button sw-button-primary" onClick={() => setForm({ title: '', parent: '', starter: mode === 'service' ? 'service' : 'blank' })} data-testid="button-create-cms-page">+ {mode === 'insights' ? 'New article' : 'New page'}</button>}
      </Title>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[['', 'All'], ['published', 'Published'], ['draft', 'Drafts'], ['scheduled', 'Scheduled']].map(([v, n]) => <Pill key={n} active={status === v} onClick={() => setStatus(v)}>{n} ({all.filter((p) => !v || p.status === v).length})</Pill>)}
        <input aria-label="Search pages" className="sw-field !w-56 sm:ml-auto" placeholder="Search pages" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="sw-panel overflow-x-auto">
        <table className="owner-table w-full min-w-[640px]"><thead><tr>{['Page', 'Status', 'Template', 'Last edited', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((p) => <tr key={p.id}>
            <td><b>{p.title}</b><span className="block text-[11px] text-[#6b7d8d]">{p.path}</span></td>
            <td><Chip tone={p.status === 'published' ? 'green' : p.status === 'draft' ? 'grey' : 'amber'}>{p.status}</Chip></td>
            <td className="capitalize">{p.template.replace('-', ' ')}</td>
            <td>{p.updatedBy.startsWith('user_') ? `${nameOf(p.updatedBy)} · ` : ''}{stamp(p.updatedAt)}</td>
            <td className="whitespace-nowrap text-right"><Link href={`/portal/admin/cms/pages/${p.id}`} className="sw-button" data-testid={`link-edit-page-${p.id}`}>{readOnly ? 'View' : 'Configure'}</Link>
              {!readOnly && p.status === 'draft' && !p.publishedAt && <button type="button" className="sw-button ml-1" onClick={() => window.confirm(`Delete “${p.title}”?`) && remove.mutate({ id: p.id }, { onSuccess: () => void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() }) })}>Delete</button>}</td>
          </tr>)}</tbody></table>
        {!shown.length && <Nothing>{query.isLoading ? 'Loading pages…' : 'No pages in this view.'}</Nothing>}
      </div>
      {form && (
        <Modal title={mode === 'insights' ? 'New article' : 'Create a new page'} onClose={() => setForm(null)}>
          <form onSubmit={submit} className="grid gap-3">
            <label className={label}>Page title<input required className="sw-field mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-testid="input-cms-title" /></label>
            <p className="rounded-lg bg-[#f3f5f7] p-2 text-[12px]">labourcodeadvisor.com{path}</p>
            {mode === 'pages' && <label className={label}>Parent page<select className="sw-field mt-1" value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })}><option value="">None</option><option value="/services">Services</option><option value="/resources">Resources</option><option value="/about">About</option></select></label>}
            {mode !== 'insights' && <div><p className={label}>Start from</p><div className="mt-1 grid grid-cols-3 gap-2">{Object.entries(STARTERS).map(([key, [name, note]]) => <button key={key} type="button" aria-pressed={form.starter === key} onClick={() => setForm({ ...form, starter: key })} className={cn('rounded-xl border-2 p-3 text-left text-[12px] font-bold', form.starter === key ? 'border-orange bg-[#fdf1e2]' : 'border-[#e3e8ec]')}>{name}<span className="block text-[11px] font-normal text-[#6b7d8d]">{note}</span></button>)}</div></div>}
            <p className="text-[11.5px] text-[#6b7d8d]">The page is created as a draft. Nothing goes live until you publish it.</p>
            <button type="submit" className="sw-button sw-button-primary" disabled={create.isPending} data-testid="button-save-cms-page">Create draft & open builder</button>
          </form>
        </Modal>
      )}
    </>
  );
}

type Item = Record<string, string>;
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v));

function SectionFields({ section, disabled, onChange }: { section: CmsSection; disabled: boolean; onChange: (s: CmsSection) => void }) {
  const content = section.content as Record<string, unknown>;
  const set = (key: string, value: unknown) => onChange({ ...section, content: { ...content, [key]: value } });
  const items = Array.isArray(content.items) ? (content.items as Item[]) : [];
  const fields = ITEMS[section.type];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <label className={label}>Section heading<input className="sw-field mt-1" value={section.title} onChange={(e) => onChange({ ...section, title: e.target.value })} data-testid="input-section-title" /></label>
      {FIELDS[section.type]?.map(([key, name]) => <label key={key} className={label}>{name}{key === 'body' ? <textarea className="sw-field mt-1 min-h-24" value={str(content[key])} onChange={(e) => set(key, e.target.value)} data-testid={`input-field-${key}`} /> : <input className="sw-field mt-1" value={str(content[key])} onChange={(e) => set(key, e.target.value)} data-testid={`input-field-${key}`} />}</label>)}
      {fields && <>
        {items.map((item, i) => (
          <div key={i} className="rounded-lg border border-[#e3e8ec] p-2">
            <div className="flex justify-between text-[11px] font-bold"><span>Item {i + 1}</span><button type="button" className="text-rust underline" onClick={() => set('items', items.filter((_, n) => n !== i))}>Remove</button></div>
            {fields.map(([key, name]) => <label key={key} className={cn(label, 'mt-1')}>{name}<input className="sw-field mt-1" value={str(item[key])} onChange={(e) => set('items', items.map((x, n) => n === i ? { ...x, [key]: e.target.value } : x))} /></label>)}
          </div>
        ))}
        <button type="button" className="sw-button w-full" onClick={() => set('items', [...items, {}])}>+ Add item</button>
      </>}
      {section.type === 'list' && <label className={label}>One line per point<textarea className="sw-field mt-1 min-h-32" value={Array.isArray(content.items) ? (content.items as unknown[]).map(str).join('\n') : str(content.items)} onChange={(e) => set('items', e.target.value.split('\n'))} /></label>}
      {section.type === 'table' && <>
        <label className={label}>Column names, separated by |<input className="sw-field mt-1" value={Array.isArray(content.headers) ? content.headers.join(' | ') : ''} onChange={(e) => set('headers', e.target.value.split('|').map((v) => v.replace(/^ | $/g, '')))} /></label>
        <label className={label}>One row per line, cells separated by |<textarea className="sw-field mt-1 min-h-32" value={Array.isArray(content.rows) ? (content.rows as string[][]).map((r) => r.join(' | ')).join('\n') : ''} onChange={(e) => set('rows', e.target.value.split('\n').map((r) => r.split('|').map((v) => v.replace(/^ | $/g, ''))))} /></label>
      </>}
    </fieldset>
  );
}

export function PageEditor({ id, readOnly }: { id: number; readOnly: boolean }) {
  const query = useGetCmsPage(id, { query: { queryKey: getGetCmsPageQueryKey(id) } });
  const update = useUpdateCmsPage();
  const publish = usePublishCmsPage();
  const client = useQueryClient();
  const [page, setPage] = useState<CmsPage | null>(null);
  const [selected, setSelected] = useState('settings');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [confirming, setConfirming] = useState(false);
  const [when, setWhen] = useState('');
  useEffect(() => { if (query.data && page?.id !== query.data.id) { setPage(query.data); setSelected(query.data.sections[0]?.id ?? 'settings'); } }, [query.data, page?.id]);
  if (!page || page.id !== id) return <p role={query.isError ? 'alert' : 'status'} className="sw-panel p-6 text-sm">{query.isError ? 'This page could not be loaded.' : 'Loading page…'}</p>;

  const dirty = JSON.stringify(page) !== JSON.stringify(query.data);
  const sections = page.sections;
  const setSections = (next: CmsSection[]) => setPage({ ...page, sections: next });
  const current = sections.find((s) => s.id === selected);
  const publishable = Boolean(page.intro?.trim() || sections.some((s) => s.enabled && hasContent(s.content)));
  const refresh = (saved: CmsPage) => {
    setPage(saved);
    client.setQueryData(getGetCmsPageQueryKey(id), saved);
    void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() });
    void client.invalidateQueries({ queryKey: getGetPublishedCmsPageQueryKey({ path: saved.path }) });
  };
  const save = (then?: () => void) => update.mutate({ id, data: { title: page.title, path: page.path, slug: page.slug, intro: page.intro, seoTitle: page.seoTitle, seoDescription: page.seoDescription, sections } }, {
    onSuccess: (saved) => { refresh(saved); then?.(); }, onError: () => window.alert('The draft could not be saved. Check that the page address is not already used.'),
  });
  const publishNow = () => {
    const publishAt = when ? new Date(when).toISOString() : undefined;
    const run = () => publish.mutate({ id, data: publishAt ? { publishAt } : {} }, { onSuccess: (p) => { refresh(p); setConfirming(false); }, onError: () => window.alert('The page could not be published.') });
    if (dirty) save(run); else run();
  };
  const move = (i: number, by: number) => { const next = [...sections]; if (!next[i + by]) return; [next[i], next[i + by]] = [next[i + by], next[i]]; setSections(next); };
  const add = (type: Type) => { const section = newSection(type); setSections([...sections, section]); setSelected(section.id); };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Link href="/portal/admin/cms/pages" className="sw-button">← Pages</Link>
        <h1 className="text-[18px] font-bold text-navy">{page.title}</h1>
        <Chip tone={dirty ? 'amber' : page.status === 'published' ? 'green' : 'grey'}>{dirty ? 'Unsaved changes' : page.status}</Chip>
        <div className="ml-auto flex flex-wrap gap-2">
          <Pill active={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</Pill><Pill active={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</Pill>
          {page.publishedAt && <a className="sw-button" href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}${page.path}`} target="_blank" rel="noreferrer">View page</a>}
          {!readOnly && <><button type="button" className="sw-button" disabled={update.isPending} onClick={() => save()} data-testid="button-save-page">{update.isPending ? 'Saving…' : 'Save draft'}</button><button type="button" className="sw-button sw-button-primary" disabled={!publishable} title={publishable ? undefined : 'Add content first'} onClick={() => setConfirming(true)} data-testid="button-publish-page">Publish</button></>}
        </div>
      </div>
      {hasOwnDesign(query.data!) && <p className="mb-3 rounded-lg border border-[#ead7b8] bg-[#fff8eb] px-4 py-3 text-[12px] text-[#845d27]">This page has its own design. Its existing text is not listed here. If you publish, the whole design is replaced by the sections below.</p>}
      <div className="grid items-start gap-3 xl:grid-cols-[230px_minmax(0,1fr)_280px]">
        <aside className="sw-panel p-3">
          <p className="text-[11px] font-bold uppercase text-[#6b7d8d]">Sections on this page</p>
          <ul className="mt-2 space-y-1">{sections.map((s, i) => (
            <li key={s.id} className={cn('flex items-center gap-1 rounded-lg px-2 py-1.5', selected === s.id && 'bg-[#fdf1e2]')}>
              <button type="button" className="min-w-0 flex-1 truncate text-left text-[12px] font-bold text-navy" onClick={() => setSelected(s.id)}>{i + 1} {s.title || widgetName(s.type)}</button>
              {!readOnly && <><button type="button" aria-label={`Move ${s.title} up`} onClick={() => move(i, -1)}>↑</button><button type="button" aria-label={`Move ${s.title} down`} onClick={() => move(i, 1)}>↓</button></>}
              <input type="checkbox" aria-label={`Show ${s.title}`} disabled={readOnly} checked={s.enabled} onChange={(e) => setSections(sections.map((x) => x.id === s.id ? { ...x, enabled: e.target.checked } : x))} />
            </li>
          ))}</ul>
          <button type="button" className={cn('mt-2 w-full rounded-lg px-2 py-2 text-left text-[12px] font-bold', selected === 'settings' && 'bg-[#fdf1e2]')} onClick={() => setSelected('settings')}>⚙ Page settings & SEO</button>
          {!readOnly && <div className="mt-3 border-t border-[#edf0f2] pt-3"><p className="text-[11px] font-bold uppercase text-[#6b7d8d]">Add widget</p><div className="mt-2 grid grid-cols-2 gap-1.5">{WIDGETS.map(([type, name, note]) => <button key={type} type="button" title={note} className="sw-button !justify-start !px-2 !text-[11px]" onClick={() => add(type)} data-testid={`button-widget-${type}`}>{name}</button>)}</div></div>}
        </aside>
        <div className="min-w-0 rounded-xl bg-[#e9edf1] p-3">
          <p className="mb-2 text-center text-[11px] text-[#6b7d8d]">labourcodeadvisor.com{page.path}</p>
          <div className={cn('mx-auto overflow-hidden rounded-xl bg-mist', device === 'mobile' && 'max-w-[375px]')} data-testid="page-preview">
            <header className="bg-cream p-6"><p className="font-display text-[24px] font-bold text-navy">{page.title}</p>{page.intro && <p className="mt-2 text-[13px] text-body">{page.intro}</p>}</header>
            {/* Links are inert inside the preview. */}
            <div className="space-y-3 p-3" onClickCapture={(e) => e.preventDefault()}>{sections.filter((s) => s.enabled).map((s) => <section key={s.id} onClick={() => setSelected(s.id)} className={cn('cursor-pointer rounded-xl border-2 bg-white p-4', selected === s.id ? 'border-orange' : 'border-transparent')}>{s.title && <h2 className="mb-3 text-[17px] font-bold text-navy">{s.title}</h2>}{hasContent(s.content) ? <CmsSectionBody section={s} /> : <p className="text-[12px] text-[#6b7d8d]">Add the {widgetName(s.type).toLowerCase()} content on the right.</p>}</section>)}</div>
          </div>
        </div>
        <aside className="sw-panel p-4">
          {current ? <>
            <p className="mb-3 text-[13px] font-bold text-navy">{widgetName(current.type)}</p>
            <SectionFields section={current} disabled={readOnly} onChange={(next) => setSections(sections.map((s) => s.id === next.id ? next : s))} />
            {!readOnly && <button type="button" className="sw-button mt-3 w-full" onClick={() => { if (window.confirm(`Remove “${current.title}”?`)) { setSections(sections.filter((s) => s.id !== current.id)); setSelected('settings'); } }}>Delete section</button>}
          </> : (
            <fieldset disabled={readOnly} className="space-y-3">
              <p className="text-[13px] font-bold text-navy">Page settings & SEO</p>
              {([['title', 'Page title'], ['path', 'Page address'], ['intro', 'Introduction'], ['seoTitle', 'Google title'], ['seoDescription', 'Google description']] as const).map(([key, name]) => <label key={key} className={label}>{name}{key === 'intro' || key === 'seoDescription' ? <textarea className="sw-field mt-1 min-h-20" value={page[key] ?? ''} onChange={(e) => setPage({ ...page, [key]: e.target.value })} data-testid={`input-page-${key}`} /> : <input className="sw-field mt-1" value={page[key] ?? ''} onChange={(e) => setPage({ ...page, [key]: e.target.value })} data-testid={`input-page-${key}`} />}</label>)}
            </fieldset>
          )}
        </aside>
      </div>
      {confirming && (
        <Modal title={`Publish changes to ${page.title}?`} onClose={() => setConfirming(false)}>
          <p className="text-[13px] text-body">{hasOwnDesign(query.data!) ? 'This replaces the current design of the page with your sections.' : 'Visitors will see these sections straight away, unless you pick a later time.'}</p>
          <label className={cn(label, 'mt-3')}>Publish later (optional)<input type="datetime-local" className="sw-field mt-1" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
          <div className="mt-4 flex justify-end gap-2"><button type="button" className="sw-button" onClick={() => { setPage(query.data!); setConfirming(false); }}>Undo unsaved edits</button><button type="button" className="sw-button" onClick={() => setConfirming(false)}>Cancel</button><button type="button" className="sw-button sw-button-primary" disabled={publish.isPending || update.isPending || (Boolean(when) && new Date(when).getTime() <= Date.now())} onClick={publishNow} data-testid="button-publish-confirm">{when ? 'Schedule' : 'Publish now'}</button></div>
        </Modal>
      )}
    </>
  );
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
  const own = page ? hasOwnDesign(page) : false;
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
            {own && <p className="rounded-lg bg-[#fff8eb] p-3 text-[12px] text-[#845d27]">This page has its own design and built-in Google text, so it can’t be changed here yet.</p>}
            <fieldset disabled={readOnly || own} className="space-y-3">
              <label className={label}>Google title<input className="sw-field mt-1" value={value.title} onChange={(e) => setDraft({ ...value, title: e.target.value })} /><span className="font-normal text-[#6b7d8d]">{value.title.length} of 60 characters</span></label>
              <label className={label}>Google description<textarea className="sw-field mt-1 min-h-20" value={value.description} onChange={(e) => setDraft({ ...value, description: e.target.value })} /><span className="font-normal text-[#6b7d8d]">{value.description.length} of 160 characters</span></label>
            </fieldset>
            <div className="rounded-lg border border-[#edf0f2] p-3"><p className="text-[11px] text-[#1f7a45]">labourcodeadvisor.com{page.path}</p><p className="text-[15px] text-[#1a0dab]">{value.title || page.title}</p><p className="text-[12px] text-[#4b5f73]">{value.description || 'No description yet.'}</p></div>
            {!readOnly && !own && <><button type="button" className="sw-button sw-button-primary" disabled={update.isPending || !draft} onClick={() => update.mutate({ id: page.id, data: { seoTitle: value.title, seoDescription: value.description } }, { onSuccess: () => { setDraft(null); void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() }); void client.invalidateQueries({ queryKey: getGetCmsPageQueryKey(page.id) }); } })}>Save changes</button><p className="text-[11.5px] text-[#6b7d8d]">Saved as a draft. Publish the page to make it live.</p></>}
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
