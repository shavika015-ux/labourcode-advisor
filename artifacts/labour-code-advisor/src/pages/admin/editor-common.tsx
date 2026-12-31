import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetCmsPageQueryKey, getGetPublishedCmsPageQueryKey, getListCmsPagesQueryKey, usePublishCmsPage, useUpdateCmsPage,
  type CmsPage, type CmsSection,
} from '@workspace/api-client-react';
import { cn } from '@/lib/utils';
import { Modal, label } from './common';
import { ImageField } from './fields';

export type Type = CmsSection['type'];
export const WIDGETS: [Type, string, string, string][] = [
  ['slider', 'Slider', 'Rotating banner slides', 'SL'], ['hero', 'Heading', 'Title, text and button', 'H'], ['text', 'Text', 'Paragraph of copy', 'T'], ['cards', 'Cards', 'Grid of 2–4 cards', 'CD'],
  ['list', 'List', 'Ticks, bullets, numbers', 'LI'], ['table', 'Table', 'Rows and columns', 'TB'], ['cta', 'Call to action', 'Banner with button', 'CTA'], ['image', 'Image', 'Upload or web address', 'IM'],
  ['faq', 'FAQs', 'Questions and answers', 'FQ'], ['stats', 'Key numbers', 'Numbers with labels', 'NO'],
];
export const widgetName = (type: Type) => WIDGETS.find(([t]) => t === type)?.[1] ?? type;
export const newSection = (type: Type): CmsSection => ({ id: 'section-' + crypto.randomUUID(), type, title: type === 'slider' || type === 'hero' ? '' : widgetName(type), enabled: true, content: {} });

/** Local draft of a page, with save and publish. */
export function useDraft(initial: CmsPage) {
  const update = useUpdateCmsPage();
  const publish = usePublishCmsPage();
  const client = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [page, setPage] = useState(initial);
  const [savedAt, setSavedAt] = useState('');
  const refresh = (next: CmsPage) => {
    setPage(next); setSaved(next);
    client.setQueryData(getGetCmsPageQueryKey(next.id), next);
    void client.invalidateQueries({ queryKey: getListCmsPagesQueryKey() });
    void client.invalidateQueries({ queryKey: getGetPublishedCmsPageQueryKey({ path: next.path }) });
  };
  const failed = (error: unknown) => window.alert((error as { data?: { error?: string } })?.data?.error ?? 'The change could not be saved. Please try again.');
  const save = (sections: CmsSection[], then?: () => void) => update.mutate({ id: page.id, data: { title: page.title, path: page.path, slug: page.slug, intro: page.intro, seoTitle: page.seoTitle, seoDescription: page.seoDescription, sections } }, {
    onSuccess: (next) => { refresh(next); setSavedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })); then?.(); }, onError: failed,
  });
  return {
    page, setPage, saved, savedAt, save,
    dirty: JSON.stringify(page) !== JSON.stringify(saved),
    busy: update.isPending || publish.isPending,
    undo: () => setPage(saved),
    publish: (sections: CmsSection[], when: string, then: () => void) => save(sections, () => publish.mutate({ id: page.id, data: when ? { publishAt: new Date(when).toISOString() } : {} }, { onSuccess: (next) => { refresh(next); then(); }, onError: failed })),
  };
}

export function TopBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 bg-navy px-4 py-2.5 text-white">{children}</div>;
}

export function Toggle({ label: name, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={name} disabled={disabled} onClick={() => onChange(!checked)} className={cn('relative h-[18px] w-8 shrink-0 rounded-full transition-colors', checked ? 'bg-[#1f7a45]' : 'bg-[#c5cfd6]')}><span className={cn('absolute top-[2px] size-[14px] rounded-full bg-white transition-all', checked ? 'left-4' : 'left-[2px]')} /></button>;
}

export function PublishDialog({ title, changes, busy, onUndo, onClose, onPublish }: { title: string; changes: string[]; busy: boolean; onUndo: () => void; onClose: () => void; onPublish: (when: string) => void }) {
  const [when, setWhen] = useState('');
  return (
    <Modal title={'Publish changes to ' + title + '?'} onClose={onClose}>
      <ul className="list-disc pl-5 text-[13px] text-body">{(changes.length ? changes : ['Saved draft']).map((c, i) => <li key={i}>{c}</li>)}</ul>
      <label className={cn(label, 'mt-4')}>Publish later (optional)<input type="datetime-local" className="sw-field mt-1" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
      <div className="mt-4 flex items-center gap-2"><button type="button" className="mr-auto text-[12px] font-bold text-[#b42318]" onClick={onUndo}>Undo all</button><button type="button" className="sw-button" onClick={onClose}>Cancel</button><button type="button" className="sw-button sw-button-primary" disabled={busy || (Boolean(when) && new Date(when).getTime() <= Date.now())} onClick={() => onPublish(when)} data-testid="button-publish-confirm">{when ? 'Schedule' : 'Publish now'}</button></div>
    </Modal>
  );
}

export function SeoFields({ page, setPage, readOnly, designed }: { page: CmsPage; setPage: (p: CmsPage) => void; readOnly: boolean; designed?: boolean }) {
  const fields = designed ? [['seoTitle', 'Google title'], ['seoDescription', 'Google description']] as const
    : [['title', 'Page title'], ['path', 'Page address'], ['intro', 'Introduction'], ['seoTitle', 'Google title'], ['seoDescription', 'Google description']] as const;
  return (
    <fieldset disabled={readOnly} className="space-y-3">
      <h2 className="text-[14px] font-bold text-navy">Page settings & SEO</h2>
      {designed && <p className="text-[12px] text-[#6b7d8d]">Address: {page.path}</p>}
      {fields.map(([key, name]) => <label key={key} className={label}>{name}{key === 'intro' || key === 'seoDescription' ? <textarea className="sw-field mt-1 min-h-20" value={page[key] ?? ''} onChange={(e) => setPage({ ...page, [key]: e.target.value })} data-testid={'input-page-' + key} /> : <input className="sw-field mt-1" value={page[key] ?? ''} onChange={(e) => setPage({ ...page, [key]: e.target.value })} data-testid={'input-page-' + key} />}</label>)}
    </fieldset>
  );
}

type Item = Record<string, string>;
const ITEMS: Partial<Record<Type, [string, [string, string][]]>> = {
  slider: ['Slide', [['title', 'Title'], ['body', 'Subtitle'], ['label', 'Button label'], ['path', 'Button opens']]], cards: ['Card', [['title', 'Title'], ['body', 'Text']]], faq: ['Question', [['question', 'Question'], ['answer', 'Answer']]], stats: ['Number', [['value', 'Number'], ['label', 'Label']]],
};
const FIELDS: Partial<Record<Type, [string, string][]>> = {
  hero: [['heading', 'Heading'], ['subheading', 'Subheading'], ['body', 'Text'], ['label', 'Button text'], ['path', 'Button opens (page address)']],
  text: [['body', 'Text']], cta: [['heading', 'Heading'], ['body', 'Text'], ['label', 'Button text'], ['path', 'Button opens (page address)']],
  image: [['alt', 'Describe the image'], ['caption', 'Caption']],
};
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));

export function WidgetFields({ section, disabled, onChange }: { section: CmsSection; disabled: boolean; onChange: (s: CmsSection) => void }) {
  const content = section.content as Record<string, unknown>;
  const set = (key: string, value: unknown) => onChange({ ...section, content: { ...content, [key]: value } });
  const items = Array.isArray(content.items) ? (content.items as Item[]) : [];
  const fields = ITEMS[section.type];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <p className="flex justify-between gap-2 text-[14px] font-bold text-navy">{widgetName(section.type)} widget<span className="text-[11px] font-normal text-[#6b7d8d]">Changes show live</span></p>
      <label className={label}>Section heading<input className="sw-field mt-1" value={section.title} onChange={(e) => onChange({ ...section, title: e.target.value })} data-testid="input-section-title" /></label>
      {section.type === 'image' && <ImageField name="Image" value={str(content.src)} onChange={(v) => set('src', v)} />}
      {FIELDS[section.type]?.map(([key, name]) => <label key={key} className={label}>{name}{key === 'body' ? <textarea className="sw-field mt-1 min-h-24" value={str(content[key])} onChange={(e) => set(key, e.target.value)} data-testid={'input-field-' + key} /> : <input className="sw-field mt-1" value={str(content[key])} onChange={(e) => set(key, e.target.value)} data-testid={'input-field-' + key} />}</label>)}
      {fields && <>
        {items.map((item, i) => (
          <div key={i} className="rounded-lg border border-[#e3e8ec] p-2.5">
            <div className="flex justify-between text-[11.5px] font-bold"><span>{fields[0]} {i + 1}</span><button type="button" className="text-[#b42318]" onClick={() => set('items', items.filter((_, n) => n !== i))}>Remove</button></div>
            {fields[1].map(([key, name]) => <label key={key} className={cn(label, 'mt-1.5')}>{name}<input className="sw-field mt-1" value={str(item[key])} onChange={(e) => set('items', items.map((x, n) => (n === i ? { ...x, [key]: e.target.value } : x)))} /></label>)}
          </div>
        ))}
        <button type="button" className="sw-button w-full !border-dashed" onClick={() => set('items', [...items, {}])}>+ Add {fields[0].toLowerCase()}</button>
      </>}
      {section.type === 'slider' && <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={content.autoplay !== false} onChange={(e) => set('autoplay', e.target.checked)} />Auto-play every 6 seconds</label>}
      {section.type === 'list' && <label className={label}>One line per point<textarea className="sw-field mt-1 min-h-32" value={Array.isArray(content.items) ? (content.items as unknown[]).map(str).join('\n') : str(content.items)} onChange={(e) => set('items', e.target.value.split('\n'))} /></label>}
      {section.type === 'table' && <>
        <label className={label}>Column names, separated by |<input className="sw-field mt-1" value={Array.isArray(content.headers) ? content.headers.join(' | ') : ''} onChange={(e) => set('headers', e.target.value.split('|').map((v) => v.replace(/^ | $/g, '')))} /></label>
        <label className={label}>One row per line, cells separated by |<textarea className="sw-field mt-1 min-h-32" value={Array.isArray(content.rows) ? (content.rows as string[][]).map((r) => r.join(' | ')).join('\n') : ''} onChange={(e) => set('rows', e.target.value.split('\n').map((r) => r.split('|').map((v) => v.replace(/^ | $/g, ''))))} /></label>
      </>}
      <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={content.hideOnMobile !== true} onChange={(e) => set('hideOnMobile', !e.target.checked)} />Show on mobile</label>
    </fieldset>
  );
}
