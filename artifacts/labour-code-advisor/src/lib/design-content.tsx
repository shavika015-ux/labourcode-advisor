/**
 * Keeps the hand-designed pages editable from the CMS.
 * A page lists its sections with their current content as defaults. The published
 * CMS page only stores what was changed, the order, and which sections are hidden.
 * Inside the CMS preview frame the draft arrives by postMessage instead.
 */
import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CmsSection } from '@workspace/api-client-react';
import { CmsSectionBody } from '@/pages/cms-public-snapshot';
import { cn } from '@/lib/utils';

export const DESIGN_PREFIX = 'design:';
/** A duplicated section is stored as design:<key>#<copy>; this gives back the <key>. */
export const baseId = (id: string) => id.split('#')[0]!;
export const isPreview = () => new URLSearchParams(window.location.search).has('cmsPreview') && window.parent !== window;

export interface DesignSection<T extends object = any> {
  key: string;
  label: string;
  note?: string;
  content: T;
  render: (content: T) => ReactNode;
}
export interface SchemaSection { key: string; label: string; note?: string; content: Record<string, unknown> }

/** Builds one typed section entry. */
export const section = <T extends object>(key: string, label: string, content: T, render: (c: T) => ReactNode, note?: string): DesignSection<T> =>
  ({ key, label, content, render, note });

interface State { sections: CmsSection[]; selected: string }
const DesignContext = createContext<State>({ sections: [], selected: '' });

export function DesignProvider({ sections, children }: { sections: CmsSection[]; children: ReactNode }) {
  const [draft, setDraft] = useState<State | null>(null);
  useEffect(() => {
    if (!isPreview()) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== 'cms:content') return;
      setDraft({ sections: event.data.sections, selected: event.data.selected });
    };
    // Links stay put inside the preview, so the editor never leaves the page being edited.
    const stay = (event: MouseEvent) => { if ((event.target as Element).closest?.('a')) { event.preventDefault(); event.stopPropagation(); } };
    window.addEventListener('message', receive);
    document.addEventListener('click', stay, true);
    window.parent.postMessage({ type: 'cms:ready' }, window.location.origin);
    return () => { window.removeEventListener('message', receive); document.removeEventListener('click', stay, true); };
  }, []);
  return <DesignContext.Provider value={draft ?? { sections, selected: '' }}>{children}</DesignContext.Provider>;
}

const backgrounds: Record<string, string> = { white: 'bg-white', 'light grey': 'bg-mist', cream: 'bg-cream' };

export function DesignSections({ sections }: { sections: DesignSection[] }) {
  const { sections: saved, selected } = useContext(DesignContext);
  const preview = isPreview();
  const schema = JSON.stringify(sections.map(({ key, label, note, content }) => ({ key, label, note, content })));

  useEffect(() => {
    if (preview) window.parent.postMessage({ type: 'cms:schema', sections: JSON.parse(schema) }, window.location.origin);
    const again = (event: MessageEvent) => { if (preview && event.source === window.parent && event.data?.type === 'cms:schema?') window.parent.postMessage({ type: 'cms:schema', sections: JSON.parse(schema) }, window.location.origin); };
    window.addEventListener('message', again);
    return () => window.removeEventListener('message', again);
  }, [preview, schema]);
  useEffect(() => {
    if (preview && selected) document.querySelector(`[data-cms-key="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [preview, selected]);

  const byKey = new Map(sections.map((s) => [s.key, s]));
  const ordered: { key: string; label: string; node: ReactNode }[] = [];
  const used = new Set<string>();
  for (const item of saved) {
    if (!item.id.startsWith(DESIGN_PREFIX)) {
      if (item.enabled) ordered.push({ key: item.id, label: item.title, node: <div className="wrap py-10">{item.title && <h2 className="h2 mb-4">{item.title}</h2>}<CmsSectionBody section={item} /></div> });
      continue;
    }
    const key = item.id.slice(DESIGN_PREFIX.length);
    const base = baseId(key);
    const own = byKey.get(base);
    if (!own) continue;
    used.add(base);
    if (item.enabled) ordered.push({ key, label: own.label, node: render(own, item.content) });
  }
  // Sections added to the website code after this page was last saved keep their place.
  sections.forEach((s, index) => {
    if (!used.has(s.key)) ordered.splice(Math.min(index, ordered.length), 0, { key: s.key, label: s.label, node: render(s, {}) });
  });

  return <>{ordered.map((s) => preview ? (
    <div key={s.key} data-cms-key={s.key} className={cn('relative flow-root scroll-mt-24', selected === s.key && 'outline outline-[3px] -outline-offset-[3px] outline-orange')}
      onClickCapture={(e) => { e.preventDefault(); window.parent.postMessage({ type: 'cms:select', key: s.key }, window.location.origin); }}>
      {selected === s.key && <span className="absolute right-0 top-0 z-40 rounded-bl-lg bg-orange px-2.5 py-1 text-[11px] font-bold text-navy">Editing: {s.label}</span>}
      {s.node}
    </div>
  ) : <Fragment key={s.key}>{s.node}</Fragment>)}</>;
}

function render(s: DesignSection, saved: Record<string, unknown>) {
  const content: Record<string, unknown> = { ...(s.content as Record<string, unknown>), ...saved };
  const node = s.render(content);
  const tone = backgrounds[String(content.background ?? '')];
  return tone ? <div className={cn('py-1', tone)}>{node}</div> : node;
}
