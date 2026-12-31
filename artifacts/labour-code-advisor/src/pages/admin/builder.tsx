import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import type { CmsPage, CmsSection } from '@workspace/api-client-react';
import { CmsPageSections } from '@/pages/cms-public-snapshot';
import { cn } from '@/lib/utils';
import { Chip } from '../staff/ui';
import { PublishDialog, SeoFields, TopBar, WIDGETS, WidgetFields, newSection, useDraft, widgetName, type Type } from './editor-common';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function Builder({ initial, readOnly }: { initial: CmsPage; readOnly: boolean }) {
  const draft = useDraft(initial);
  const { page, setPage, saved, dirty } = draft;
  const [selected, setSelected] = useState(initial.sections[0]?.id ?? '');
  const [tab, setTab] = useState<'widget' | 'page'>('widget');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [preview, setPreview] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const sections = page.sections;
  const current = sections.find((s) => s.id === selected);
  const setSections = (next: CmsSection[]) => setPage({ ...page, sections: next });
  const move = (i: number, by: number) => { const next = [...sections]; if (!next[i + by]) return; [next[i], next[i + by]] = [next[i + by], next[i]]; setSections(next); };
  const insert = (section: CmsSection) => {
    const at = sections.findIndex((s) => s.id === selected);
    const next = [...sections];
    next.splice(at < 0 ? next.length : at + 1, 0, section);
    setSections(next); setSelected(section.id); setTab('widget');
  };
  const add = (type: Type) => insert(newSection(type));
  const changes = [...sections.filter((s) => JSON.stringify(s) !== JSON.stringify(saved.sections.find((x) => x.id === s.id))).map((s) => s.title || widgetName(s.type)), ...(sections.map((s) => s.id).join() !== saved.sections.map((s) => s.id).join() ? ['Widgets added, removed or reordered'] : [])];

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#eef1f4] text-navy">
      <TopBar>
        <Link href="/portal/admin/cms/pages" className="text-[12px] text-ice hover:text-white">← Pages</Link>
        <h1 className="!text-[15px] font-bold text-white">{page.title}</h1>
        <Chip tone={dirty || page.status !== 'published' ? 'amber' : 'green'}>{dirty ? 'Unsaved changes' : page.status}</Chip>
        {draft.savedAt && <span className="text-[11px] text-ice">Draft saved {draft.savedAt}</span>}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-white/10 p-1">{(['desktop', 'mobile'] as const).map((d) => <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={cn('rounded-md px-3 py-1 text-[11.5px] font-bold capitalize', device === d ? 'bg-white text-navy' : 'text-ice')}>{d}</button>)}</div>
          <button type="button" className="sw-button" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Back to editing' : 'Preview'}</button>
          {page.publishedAt && <a className="sw-button" href={base + page.path} target="_blank" rel="noreferrer">View page</a>}
          {!readOnly && <><button type="button" className="sw-button" disabled={draft.busy} onClick={() => draft.save(sections)} data-testid="button-save-page">{draft.busy ? 'Saving…' : 'Save draft'}</button>
            <button type="button" className="sw-button sw-button-primary" disabled={draft.busy} onClick={() => setConfirming(true)} data-testid="button-publish-page">Publish</button></>}
        </div>
      </TopBar>
      <div className={cn('grid min-h-0 flex-1', preview ? 'grid-cols-1' : 'grid-rows-[170px_1fr_260px] lg:grid-cols-[210px_minmax(0,1fr)_290px] lg:grid-rows-1')}>
        {!preview && (
          <aside className="overflow-y-auto border-r border-[#dfe5e9] bg-white p-3">
            <p className="text-[11px] font-bold uppercase tracking-[.08em] text-[#6b7d8d]">Add widget</p>
            <p className="mb-2 mt-1 text-[11px] text-[#6b7d8d]">Click to insert below the selected widget</p>
            <div className="grid gap-1.5">{WIDGETS.map(([type, name, note, code]) => (
              <button key={type} type="button" disabled={readOnly} onClick={() => add(type)} data-testid={'button-widget-' + type} className="flex items-center gap-2.5 rounded-lg border border-[#e3e8ec] px-2.5 py-2 text-left hover:border-orange">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#fdf1e2] text-[10.5px] font-bold text-rust">{code}</span>
                <span><span className="block text-[12px] font-bold">{name}</span><span className="block text-[10.5px] text-[#6b7d8d]">{note}</span></span>
              </button>
            ))}</div>
          </aside>
        )}
        <div className="min-w-0 overflow-y-auto p-4">
          <div className={cn('mx-auto', device === 'mobile' ? 'max-w-[390px]' : 'max-w-[900px]')}>
            <p className="flex justify-between rounded-t-xl bg-[#f7f9fa] px-3 py-2 text-[11px] text-[#6b7d8d]"><span>labourcodeadvisor.com{page.path}</span><span>{sections.length} {sections.length === 1 ? 'widget' : 'widgets'}</span></p>
            <div className={cn('min-h-[420px] bg-white p-4 shadow-sm', device === 'mobile' && 'cms-mobile')} data-testid="page-preview" onClickCapture={(e) => e.preventDefault()}>
              {!sections.length && <p className="p-10 text-center text-[13px] text-[#6b7d8d]">This page is empty. Add a widget from the left.</p>}
              <CmsPageSections sections={sections} edit={preview ? undefined : { selected, mobile: device === 'mobile', onSelect: (id) => { setSelected(id); setTab('widget'); }, toolbar: (s, i) => (
                <div className="absolute -top-3 right-2 z-10 flex items-center gap-2 rounded-lg bg-navy px-2.5 py-1.5 text-white" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[11px] font-bold">{widgetName(s.type)}</span>
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={13} /></button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={13} /></button>
                  <button type="button" aria-label="Duplicate" onClick={() => insert({ ...structuredClone(s), id: 'section-' + crypto.randomUUID() })}><Copy size={13} /></button>
                  <button type="button" aria-label="Delete" onClick={() => setSections(sections.filter((x) => x.id !== s.id))}><Trash2 size={13} /></button>
                </div>
              ), readOnly }} />
            </div>
          </div>
        </div>
        {!preview && (
          <aside className="overflow-y-auto border-l border-[#dfe5e9] bg-white">
            <div className="grid grid-cols-2 border-b border-[#e3e8ec]">{([['widget', 'Widget'], ['page', 'Page settings']] as const).map(([t, n]) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cn('border-b-2 py-2.5 text-[12px] font-bold', tab === t ? 'border-orange' : 'border-transparent text-[#6b7d8d]')}>{n}</button>)}</div>
            <div className="p-4">
              {tab === 'page' ? <SeoFields page={page} setPage={setPage} readOnly={readOnly} />
                : current ? <>
                  <WidgetFields key={current.id} section={current} disabled={readOnly} onChange={(next) => setSections(sections.map((s) => (s.id === next.id ? next : s)))} />
                  {!readOnly && <button type="button" className="sw-button mt-3 w-full !border-[#f1c5c0] !text-[#b42318]" onClick={() => { setSections(sections.filter((s) => s.id !== current.id)); setSelected(''); }}>Delete widget</button>}
                </> : <p className="text-[12px] text-[#6b7d8d]">Select a widget on the page, or add one from the left.</p>}
            </div>
          </aside>
        )}
      </div>
      {confirming && <PublishDialog title={page.title} changes={changes} busy={draft.busy} onUndo={() => { draft.undo(); setConfirming(false); }} onClose={() => setConfirming(false)} onPublish={(when) => draft.publish(sections, when, () => setConfirming(false))} />}
    </div>
  );
}
