import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowDown, ArrowUp, Copy, Settings, Trash2 } from 'lucide-react';
import { useListCmsPages, type CmsPage, type CmsSection } from '@workspace/api-client-react';
import { DESIGN_PREFIX, baseId, type SchemaSection } from '@/lib/design-content';
import { cn } from '@/lib/utils';
import { Chip } from '../staff/ui';
import { Modal, label } from './common';
import { Fields, fieldName } from './fields';
import { PublishDialog, SeoFields, Toggle, TopBar, WIDGETS, WidgetFields, newSection, useDraft, widgetName } from './editor-common';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const SHARED: Record<string, { name: string; note: string; fields: string[]; links: [string, string][] }> = {
  header: { name: 'Header', note: 'The top strip, login button and main button.', fields: ['Logo', 'Phone', 'Email', 'Main menu'], links: [['Edit menus', '/portal/admin/cms/menus'], ['Logo, phone and colours', '/portal/admin/appearance']] },
  floating: { name: 'Floating buttons', note: 'Call and WhatsApp buttons in the corner of every page.', fields: ['WhatsApp number', 'Phone number'], links: [['Edit contact numbers', '/portal/admin/appearance']] },
  footer: { name: 'Footer', note: 'The bottom of every page.', fields: ['Footer links', 'Phone', 'Logo'], links: [['Edit footer links', '/portal/admin/cms/menus'], ['Logo and phone', '/portal/admin/appearance']] },
};

/** Saved sections, completed with any the page has that were never saved. */
function complete(saved: CmsSection[], schema: SchemaSection[]): CmsSection[] {
  if (!schema.length) return saved.length ? saved : [{ id: DESIGN_PREFIX + '_page', type: 'text', title: 'Page', enabled: true, content: { _design: '_page' } }];
  const keys = new Set(schema.map((s) => DESIGN_PREFIX + s.key));
  const next = saved.filter((s) => !s.id.startsWith(DESIGN_PREFIX) || keys.has(baseId(s.id)));
  schema.forEach((s, i) => {
    const id = DESIGN_PREFIX + s.key;
    if (!next.some((x) => x.id === id)) next.splice(Math.min(i, next.length), 0, { id, type: 'text', title: s.label, enabled: true, content: { _design: s.key } });
  });
  return next;
}

export function ConfigEditor({ initial, readOnly }: { initial: CmsPage; readOnly: boolean }) {
  const [, go] = useLocation();
  const pages = [...(useListCmsPages().data ?? [])].sort((a, b) => a.id - b.id);
  const draft = useDraft(initial);
  const { page, setPage } = draft;
  const [schema, setSchema] = useState<SchemaSection[]>([]);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState('');
  const [view, setView] = useState<'edit' | 'what'>('edit');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [confirming, setConfirming] = useState(false);
  const [adding, setAdding] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 700, h: 600 });

  const sections = complete(page.sections, schema);
  const baseline = complete(draft.saved.sections, schema);
  const sectionsDirty = JSON.stringify(sections) !== JSON.stringify(baseline);
  const designed = schema.length > 0;
  const listed = sections.filter((s) => s.id !== DESIGN_PREFIX + '_page');
  const current = sections.find((s) => s.id === selected);
  const own = current && schema.find((s) => DESIGN_PREFIX + s.key === baseId(current.id));
  // Built-in originals can only be hidden; copies and added widgets can be deleted.
  const removable = !!current && (!current.id.startsWith(DESIGN_PREFIX) || current.id.includes('#'));
  const copyable = !!current && (!own || Object.keys(own.content).length > 0);
  const insert = (section: CmsSection, after: string) => {
    const at = sections.findIndex((s) => s.id === after);
    const next = [...sections];
    next.splice(at < 0 ? next.length : at + 1, 0, section);
    setSections(next);
    setSelected(section.id);
    setView('edit');
  };
  // A copy starts with the same content and is then edited on its own.
  const copyOf = (source: CmsSection, after = source.id) => {
    const builtIn = source.id.startsWith(DESIGN_PREFIX);
    const id = builtIn ? baseId(source.id) + '#' + crypto.randomUUID().slice(0, 8) : 'section-' + crypto.randomUUID();
    insert({ ...structuredClone(source), id, enabled: true, title: builtIn ? source.title.replace(/ \(copy\)$/, '') + ' (copy)' : source.title }, after);
  };
  const remove = () => { if (current) { setSections(sections.filter((s) => s.id !== current.id)); setSelected(''); } };
  const setSections = (next: CmsSection[]) => setPage({ ...page, sections: next });
  const patch = (id: string, change: Partial<CmsSection>) => setSections(sections.map((s) => (s.id === id ? { ...s, ...change } : s)));
  const move = (id: string, by: number) => { const next = [...sections]; const i = next.findIndex((s) => s.id === id); if (!next[i + by]) return; [next[i], next[i + by]] = [next[i + by], next[i]]; setSections(next); };
  const key = current?.id.startsWith(DESIGN_PREFIX) ? current.id.slice(DESIGN_PREFIX.length) : current?.id ?? '';

  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: 'cms:content', sections, selected: key }, window.location.origin);
  }, [JSON.stringify(sections), key]);
  useEffect(() => { send(); }, [send, ready, view]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'cms:schema') { setSchema(event.data.sections); setReady(true); setSelected((s) => s || DESIGN_PREFIX + event.data.sections[0]?.key); send(); }
      if (event.data?.type === 'cms:ready') send();
      if (event.data?.type === 'cms:select') { const id = event.data.key; setSelected(id.startsWith('section-') ? id : DESIGN_PREFIX + id); }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [send]);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [view]);

  const width = device === 'mobile' ? 390 : 1280;
  const scale = Math.min(1, size.w / width);
  const changed = [
    ...sections.filter((s) => JSON.stringify(s) !== JSON.stringify(baseline.find((b) => b.id === s.id))).map((s) => s.title),
    ...(sections.map((s) => s.id).join() !== baseline.map((s) => s.id).join() ? ['Sections added, removed or reordered'] : []),
    ...(['title', 'intro', 'seoTitle', 'seoDescription'] as const).some((k) => page[k] !== draft.saved[k]) ? ['Page settings & SEO'] : [],
  ];
  const dirty = sectionsDirty || draft.dirty;
  const number = (id: string) => listed.findIndex((s) => s.id === id) + 1;
  const open = (id: string) => { setSelected(id); setView('edit'); };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#eef1f4] text-navy">
      <datalist id="cms-links">{pages.map((p) => <option key={p.id} value={p.path}>{p.title}</option>)}</datalist>
      <TopBar>
        <Link href="/portal/admin/cms/pages" className="text-[12px] text-ice hover:text-white">← Pages</Link>
        <label className="flex items-center gap-2 text-[12px] text-ice">Page<select className="sw-field !w-52 font-bold" value={page.id} onChange={(e) => (!dirty || window.confirm('Leave without saving your changes?')) && go('/portal/admin/cms/pages/' + e.target.value)}>{pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <Chip tone={dirty || page.status !== 'published' ? 'amber' : 'green'}>{dirty ? changed.length + (changed.length === 1 ? ' change' : ' changes') + ' not saved' : page.status === 'published' ? 'Published' : 'Draft not live yet'}</Chip>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-white/10 p-1">{([['edit', 'Edit page'], ['what', 'What can I change?']] as const).map(([v, n]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn('rounded-md px-3 py-1 text-[11.5px] font-bold', view === v ? 'bg-white text-navy' : 'text-ice')}>{n}</button>)}</div>
          <a className="sw-button" href={base + page.path} target="_blank" rel="noreferrer">View page</a>
          {!readOnly && <><button type="button" className="sw-button" disabled={draft.busy} onClick={() => draft.save(sections)} data-testid="button-save-page">{draft.busy ? 'Saving…' : 'Save draft'}</button>
            <button type="button" className="sw-button sw-button-primary" disabled={!ready || draft.busy || (!dirty && page.status === 'published')} onClick={() => setConfirming(true)} data-testid="button-publish-page">Publish</button></>}
        </div>
      </TopBar>

      {view === 'what' ? (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1100px]">
            <h1 className="mb-4 text-[22px] font-bold">What you can change on {page.title}</h1>
            <div className="sw-panel divide-y divide-[#edf0f2]">
              {[
                { id: 'header', ...SHARED.header, where: 'Same on all pages' },
                ...listed.map((s) => { const def = schema.find((x) => DESIGN_PREFIX + x.key === baseId(s.id)); return { id: s.id, name: s.title, note: def?.note ?? '', where: 'Show, hide or move', fields: def ? Object.keys(def.content).map(fieldName) : [widgetName(s.type)] }; }),
                { id: 'floating', ...SHARED.floating, where: 'Same on all pages' }, { id: 'footer', ...SHARED.footer, where: 'Same on all pages' },
                { id: 'settings', name: 'Page settings & SEO', note: 'How the page looks in Google.', where: 'Not visible on the page', fields: ['Google title', 'Google description'] },
              ].map((row) => (
                <div key={row.id} className="grid items-center gap-3 px-5 py-4 md:grid-cols-[260px_1fr_auto]">
                  <div><p className="text-[13px] font-bold">{row.name}</p><p className="text-[11.5px] text-[#6b7d8d]">{row.note}</p><p className="text-[11px] font-bold text-rust">{row.where}</p></div>
                  <div className="flex flex-wrap gap-1.5">{row.fields.length ? row.fields.map((f) => <span key={f} className="rounded-md bg-[#eef2f5] px-2 py-1 text-[11px]">{f}</span>) : <span className="text-[11px] text-[#6b7d8d]">Show or hide only</span>}</div>
                  <button type="button" className="sw-button" onClick={() => open(row.id)}>Configure</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-rows-[180px_1fr_260px] lg:grid-cols-[230px_minmax(0,1fr)_300px] lg:grid-rows-1">
          <aside className="overflow-y-auto border-r border-[#dfe5e9] bg-white p-3">
            <p className="mb-2 text-[13px] font-bold">Sections on this page</p>
            <ul className="space-y-1.5">
              <SharedItem name="Header" active={selected === 'header'} onClick={() => open('header')} />
              {listed.map((s) => (
                <li key={s.id} className={cn('flex items-center gap-1.5 rounded-lg border px-2.5 py-2', selected === s.id ? 'border-orange bg-[#fdf1e2]' : 'border-[#e3e8ec]')}>
                  <button type="button" className="min-w-0 flex-1 truncate text-left text-[12px] font-bold" onClick={() => open(s.id)}><span className="mr-2 text-[#8593a0]">{number(s.id)}</span>{s.title || widgetName(s.type)}</button>
                  {!readOnly && selected === s.id && <><button type="button" aria-label="Move up" onClick={() => move(s.id, -1)}><ArrowUp size={13} /></button><button type="button" aria-label="Move down" onClick={() => move(s.id, 1)}><ArrowDown size={13} /></button></>}
                  <Toggle label={'Show ' + s.title} checked={s.enabled} disabled={readOnly} onChange={(enabled) => patch(s.id, { enabled })} />
                </li>
              ))}
              <SharedItem name="Floating buttons" active={selected === 'floating'} onClick={() => open('floating')} />
              <SharedItem name="Footer" active={selected === 'footer'} onClick={() => open('footer')} />
              <li><button type="button" onClick={() => open('settings')} className={cn('flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-[12px] font-bold', selected === 'settings' ? 'border-orange bg-[#fdf1e2]' : 'border-[#e3e8ec]')}><Settings size={13} />Page settings & SEO</button></li>
            </ul>
            {!readOnly && designed && <button type="button" className="sw-button mt-2 w-full !border-dashed" onClick={() => setAdding(true)}>+ Add section</button>}
          </aside>
          <div className="flex min-h-0 flex-col p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="truncate text-[11.5px] text-[#6b7d8d]">labourcodeadvisor.com{page.path}</p>
              <div className="flex rounded-lg bg-navy p-1">{(['desktop', 'mobile'] as const).map((d) => <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={cn('rounded-md px-3 py-1 text-[11.5px] font-bold capitalize', device === d ? 'bg-white text-navy' : 'text-ice')}>{d}</button>)}</div>
            </div>
            <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden">
              <div className="absolute top-0 overflow-hidden rounded-xl bg-white shadow-lg" style={{ width: width * scale, height: size.h, left: Math.max(0, (size.w - width * scale) / 2) }}>
                <iframe ref={frame} key={page.path} title="Page preview" src={base + page.path + '?cmsPreview=1'} onLoad={() => { send(); window.setTimeout(() => setReady(true), 2500); }} style={{ width, height: size.h / scale, transform: 'scale(' + scale + ')', transformOrigin: 'top left', border: 0 }} data-testid="page-preview" />
              </div>
            </div>
          </div>
          <aside className="overflow-y-auto border-l border-[#dfe5e9] bg-white p-4">
            {!readOnly && current && (own || !current.id.startsWith(DESIGN_PREFIX)) && (copyable || removable) && (
              <div className="mb-3 flex flex-wrap gap-2 border-b border-[#edf0f2] pb-3">
                {copyable && <button type="button" className="sw-button" onClick={() => copyOf(current)} data-testid="button-duplicate-section"><Copy size={13} />Duplicate section</button>}
                {removable && <button type="button" className="sw-button !border-[#f1c5c0] !text-[#b42318]" onClick={remove} data-testid="button-delete-section"><Trash2 size={13} />Delete section</button>}
              </div>
            )}
            {selected === 'settings' ? <SeoFields page={page} setPage={setPage} readOnly={readOnly} designed />
              : SHARED[selected] ? <div><h2 className="text-[16px] font-bold">{SHARED[selected].name}</h2><p className="mt-1 text-[12px] text-[#6b7d8d]">{SHARED[selected].note} It is the same on all pages.</p><div className="mt-3 grid gap-2">{SHARED[selected].links.map(([n, h]) => <Link key={n} href={h} className="sw-button">{n}</Link>)}</div></div>
              : current && own ? (
                <fieldset disabled={readOnly} key={current.id}>
                  <h2 className="text-[16px] font-bold">{own.label}</h2>
                  {own.note && <p className="mt-1 text-[12px] text-[#6b7d8d]">{own.note}</p>}
                  <div className="mt-3">{Object.keys(own.content).length ? <Fields path={own.key} value={{ ...own.content, ...Object.fromEntries(Object.entries(current.content).filter(([k]) => k !== '_design')) }} sample={own.content} onChange={(next) => patch(current.id, { content: { _design: own.key, ...Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(own.content[k]))) } })} /> : <p className="text-[12px] text-[#6b7d8d]">This part can be shown, hidden or moved. It has no text of its own to edit.</p>}</div>
                  {!readOnly && Object.keys(current.content).length > 1 && <button type="button" className="mt-4 text-[11px] font-bold text-rust underline" onClick={() => patch(current.id, { content: { _design: own.key } })}>Restore the original text</button>}
                </fieldset>
              ) : current && !current.id.startsWith(DESIGN_PREFIX) ? (
                <div key={current.id}>
                  <WidgetFields section={current} disabled={readOnly} onChange={(next) => patch(next.id, next)} />
                </div>
              ) : <p className="text-[12px] text-[#6b7d8d]">{ready && !designed ? 'The text on this page cannot be edited here yet. You can change its Google title and description under Page settings & SEO.' : 'Loading the page design…'}</p>}
          </aside>
        </div>
      )}

      {adding && (
        <Modal title="Add a section" onClose={() => setAdding(false)}>
          <div className="max-h-[65vh] overflow-y-auto pr-1">
            <p className="mb-1 text-[13px] font-bold">Sections on this page</p>
            <p className="mb-2 text-[11.5px] text-[#6b7d8d]">Adds another one with the same design. Change its content after adding.</p>
            <div className="grid grid-cols-2 gap-2">{schema.filter((d) => Object.keys(d.content).length > 0).map((d) => (
              <button key={d.key} type="button" data-testid={'button-add-' + d.key} className="rounded-lg border border-[#e3e8ec] p-3 text-left text-[12px] font-bold hover:border-orange" onClick={() => { const source = sections.find((s) => s.id === DESIGN_PREFIX + d.key); if (source) copyOf(source, current?.id ?? source.id); setAdding(false); }}>{d.label}</button>
            ))}</div>
            <p className="mb-2 mt-4 text-[13px] font-bold">Basic widgets</p>
            <div className="grid grid-cols-2 gap-2">{WIDGETS.map(([type, name, note]) => <button key={type} type="button" className="rounded-lg border border-[#e3e8ec] p-3 text-left text-[12px] font-bold hover:border-orange" onClick={() => { insert(newSection(type), current?.id ?? ''); setAdding(false); }}>{name}<span className="block text-[11px] font-normal text-[#6b7d8d]">{note}</span></button>)}</div>
          </div>
        </Modal>
      )}
      {confirming && <PublishDialog title={page.title} changes={changed} busy={draft.busy} onUndo={() => { draft.undo(); setConfirming(false); }} onClose={() => setConfirming(false)} onPublish={(when) => draft.publish(sections, when, () => setConfirming(false))} />}
    </div>
  );
}

function SharedItem({ name, active, onClick }: { name: string; active: boolean; onClick: () => void }) {
  return <li><button type="button" onClick={onClick} className={cn('w-full rounded-lg border px-2.5 py-1.5 text-left', active ? 'border-orange bg-[#fdf1e2]' : 'border-[#e3e8ec]')}><span className="block text-[12px] font-bold"><span className="mr-2 text-orange">•</span>{name}</span><span className="block pl-4 text-[10.5px] text-[#6b7d8d]">All pages</span></button></li>;
}
