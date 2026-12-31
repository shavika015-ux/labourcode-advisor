import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Link, useLocation } from 'wouter';
import {
  getGetPublishedCmsPageQueryKey,
  useGetPublishedCmsPage,
  type CmsPage,
} from '@workspace/api-client-react';
import { DESIGN_PREFIX, DesignProvider, isPreview } from '@/lib/design-content';

function renderValue(value: unknown, key: string): ReactNode {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (Array.isArray(value)) return <ul key={key} className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-body">{value.map((item, i) => <li key={`${key}-${i}`}>{renderValue(item, `${key}-${i}`)}</li>)}</ul>;
  if (typeof value === 'object') return <div key={key} className="mt-3 grid gap-3 sm:grid-cols-2">{Object.entries(value as Record<string, unknown>).map(([childKey, child]) => <div key={childKey} className="rounded-xl border border-line bg-white p-4"><p className="text-[11px] font-bold capitalize text-rust">{childKey.replaceAll('_', ' ')}</p><div className="mt-1 text-[14px] leading-relaxed text-body">{renderValue(child, `${key}-${childKey}`)}</div></div>)}</div>;
  return <span key={key}>{String(value)}</span>;
}

function textValue(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function listValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function safeHref(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const href = value.trim();
  return (href.startsWith('/') && !href.startsWith('//')) || /^https:\/\//i.test(href)
    ? href
    : null;
}

function ContentLink({ href, children, tone = 'btn-navy' }: { href: string; children: ReactNode; tone?: string }) {
  if (/^https:\/\//i.test(href)) return <a className={`btn ${tone}`} href={href}>{children}</a>;
  return <Link className={`btn ${tone}`} href={href}>{children}</Link>;
}

function Slider({ section }: { section: CmsPage['sections'][number] }) {
  const slides = listValue(section.content.items) as Record<string, unknown>[];
  const [index, setIndex] = useState(0);
  const auto = section.content.autoplay !== false;
  useEffect(() => {
    if (!auto || slides.length < 2) return;
    const timer = window.setInterval(() => setIndex((i) => i + 1), 6000);
    return () => window.clearInterval(timer);
  }, [auto, slides.length]);
  const at = slides.length ? index % slides.length : 0;
  const slide = slides[at] ?? {};
  const href = safeHref(slide.path);
  return <div className="relative min-h-[220px] overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-9">
    <span aria-hidden="true" className="absolute right-0 top-0 h-24 w-24 rounded-bl-3xl bg-orange" />
    <p className="relative max-w-[75%] font-display text-2xl font-bold sm:text-3xl">{textValue(slide.title || slide.heading) || 'Add a slide title'}</p>
    <p className="relative mt-3 max-w-[75%] text-[15px] text-ice">{textValue(slide.body || slide.text)}</p>
    {textValue(slide.label) && <div className="mt-5"><ContentLink href={href ?? '/contact'} tone="btn-orange">{textValue(slide.label)}</ContentLink></div>}
    {slides.length > 1 && <div className="mt-6 flex gap-2">{slides.map((_, i) => <button key={i} type="button" aria-label={`Slide ${i + 1}`} onClick={(e) => { e.stopPropagation(); setIndex(i); }} className={`h-2 rounded-full ${i === at ? 'w-6 bg-orange' : 'w-2 bg-white/30'}`} />)}</div>}
  </div>;
}

interface EditMode { selected: string; mobile: boolean; readOnly: boolean; onSelect: (id: string) => void; toolbar: (section: CmsPage['sections'][number], index: number) => ReactNode }

/** Widgets of a builder page, as visitors see them. The builder adds selection on top. */
export function CmsPageSections({ sections, edit }: { sections: CmsPage['sections']; edit?: EditMode }) {
  return <>{sections.map((section, index) => {
    if (!section.enabled || (edit?.mobile && section.content.hideOnMobile === true)) return null;
    const on = edit?.selected === section.id;
    return <section key={section.id} onClick={edit ? () => edit.onSelect(section.id) : undefined}
      className={cn('relative py-4', section.content.hideOnMobile === true && 'max-md:hidden', edit && 'cursor-pointer border-2 px-2', edit && (on ? 'border-orange' : 'border-transparent'))} data-testid={`published-section-${section.id}`}>
      {on && !edit.readOnly && edit.toolbar(section, index)}
      {section.title && section.type !== 'hero' && <h2 className={cn('h2 mb-4 text-navy', section.type === 'cards' && 'text-center')}>{section.title}</h2>}
      <div data-testid={`published-content-${section.id}`}><CmsSectionBody section={section}/></div>
    </section>;
  })}</>;
}

export function CmsSectionBody({ section }: { section: CmsPage['sections'][number] }) {
  const content = section.content;
  const entries = Object.entries(content);
  const items = listValue(content.items);
  if (section.type === 'hero') {
    return <div className="rounded-2xl bg-navy p-6 text-white sm:p-9">
      <p className="font-display text-2xl font-bold sm:text-3xl">{textValue(content.heading) || section.title}</p>
      {textValue(content.subheading) && <p className="mt-2 text-[17px] text-ice">{textValue(content.subheading)}</p>}
      {textValue(content.body) && <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-ice">{textValue(content.body)}</p>}
      {safeHref(content.path) && textValue(content.label) && <div className="mt-5"><ContentLink href={safeHref(content.path)!} tone="btn-orange">{textValue(content.label)}</ContentLink></div>}
    </div>;
  }
  if (section.type === 'cards') {
    return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((item, index) => {
      const card = item && typeof item === 'object' ? item as Record<string, unknown> : {};
      const title = textValue(card.title || card.heading) || textValue(item);
      const body = textValue(card.body || card.text || card.description);
      return <article key={`${section.id}-card-${index}`} className="rounded-xl border border-line bg-white p-4">
        <span className="num mb-3">{String(index + 1).padStart(2, '0')}</span>
        {title && <h3 className="font-display text-[16px] font-bold text-navy">{title}</h3>}
        {body && <p className="mt-2 text-[14px] leading-relaxed text-body">{body}</p>}
      </article>;
    })}</div>;
  }
  if (section.type === 'list') {
    return <ul className="space-y-2 text-[15px] leading-relaxed text-body">{items.filter(Boolean).map((item, index) => <li key={`${section.id}-item-${index}`} className="flex gap-3"><span aria-hidden="true" className="font-bold text-rust">✓</span>{renderValue(item, `${section.id}-${index}`)}</li>)}</ul>;
  }
  if (section.type === 'table') {
    const headers = listValue(content.headers).map(textValue);
    const rows = listValue(content.rows);
    return <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[420px] text-left text-sm">
        {headers.length > 0 && <thead className="bg-navy"><tr>{headers.map((header, index) => <th key={`${section.id}-header-${index}`} className="px-4 py-3 font-semibold text-white">{header}</th>)}</tr></thead>}
        <tbody>{rows.map((row, index) => <tr key={`${section.id}-row-${index}`} className="border-t border-line">{listValue(row).map((cell, cellIndex) => <td key={`${section.id}-${index}-${cellIndex}`} className="px-4 py-3 text-body">{renderValue(cell, `${section.id}-${index}-${cellIndex}`)}</td>)}</tr>)}</tbody>
      </table>
    </div>;
  }
  if (section.type === 'cta') {
    const href = safeHref(content.path);
    return <div className="flex flex-col gap-4 rounded-2xl bg-cream p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div>{textValue(content.heading) && <h3 className="font-display text-xl font-bold text-navy">{textValue(content.heading)}</h3>}{textValue(content.body) && <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-body">{textValue(content.body)}</p>}</div>
      {href && textValue(content.label) && <ContentLink href={href}>{textValue(content.label)}</ContentLink>}
    </div>;
  }
  if (section.type === 'image') {
    const raw = textValue(content.src);
    const src = /^data:image\/(webp|png|jpeg);base64,/.test(raw) ? raw : safeHref(raw);
    return src ? <figure><img src={src} alt={textValue(content.alt)} loading="lazy" className="max-h-[560px] w-full rounded-xl object-cover"/>{textValue(content.caption) && <figcaption className="mt-2 text-center text-xs text-soft">{textValue(content.caption)}</figcaption>}</figure>
      : <p className="text-sm text-soft">Add a secure image URL to this section.</p>;
  }
  if (section.type === 'faq') {
    return <div className="divide-y divide-line">{items.map((item, index) => {
      const faq = item && typeof item === 'object' ? item as Record<string, unknown> : {};
      const question = textValue(faq.question || faq.q) || textValue(item);
      const answer = textValue(faq.answer || faq.a || faq.body);
      return <details key={`${section.id}-faq-${index}`} className="py-3"><summary className="cursor-pointer font-semibold text-navy">{question}</summary>{answer && <p className="mt-2 text-sm leading-relaxed text-body">{answer}</p>}</details>;
    })}</div>;
  }
  if (section.type === 'slider') return <Slider section={section} />;
  if (section.type === 'stats') {
    return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map((item, index) => {
      const stat = item && typeof item === 'object' ? item as Record<string, unknown> : {};
      return <div key={`${section.id}-stat-${index}`} className="rounded-xl bg-mist p-4"><p className="font-display text-2xl font-bold text-navy">{textValue(stat.value) || textValue(item)}</p><p className="mt-1 text-xs text-soft">{textValue(stat.label)}</p></div>;
    })}</div>;
  }
  if (section.type === 'text') {
    const body = textValue(content.body || content.text || content.description);
    return body ? <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-body">{body}</p> : <div>{entries.map(([key, value]) => <div key={key}>{renderValue(value, `${section.id}-${key}`)}</div>)}</div>;
  }
  return <div className="space-y-3 text-[15px] leading-relaxed text-body">{entries.map(([key, value]) => <div key={key}>{key !== 'body' && key !== 'text' && key !== 'description' && <h3 className="mb-1 font-display text-[15px] font-bold capitalize text-navy">{key.replaceAll('_', ' ')}</h3>}{renderValue(value, `${section.id}-${key}`)}</div>)}</div>;
}

export function CmsPublicSnapshot({ page }: { page: CmsPage }) {
  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = description?.content;
    document.title = page.seoTitle || page.title;
    if (description && page.seoDescription) description.content = page.seoDescription;
    return () => {
      document.title = previousTitle;
      if (description && previousDescription !== undefined) description.content = previousDescription;
    };
  }, [page.seoDescription, page.seoTitle, page.title]);

  const enabled = page.sections.filter((section) => section.enabled);
  return <article className="min-h-[60dvh] pb-16" data-testid={`published-cms-page-${page.id}`}>
    <header className="border-b border-line bg-cream py-12 sm:py-16">
      <div className="wrap">
        {page.category && <p className="eyebrow">{page.category}</p>}
        <h1 className="h1 mt-3 max-w-4xl text-navy">{page.title}</h1>
        {page.intro && <p className="mt-5 max-w-3xl text-[17px] leading-relaxed text-body" data-testid={`published-page-intro-${page.id}`}>{page.intro}</p>}
      </div>
    </header>
    <div className="wrap mt-6 max-w-[1000px]">
      <CmsPageSections sections={page.sections} />
      {!enabled.length && !page.intro && <p className="tile p-8 text-body">This published page does not have visible sections.</p>}
    </div>
  </article>;
}

/** Pages with their own design keep it; the CMS only supplies the edited content. */
const keepsDesign = (page: CmsPage) => (page.sections.length === 0 && page.settings?.source === 'existing_site') || page.sections.some((s) => s.id.startsWith(DESIGN_PREFIX));

export function PublishedCmsRoute({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const path = location.split('?')[0] || '/';
  const params = { path };
  const query = useGetPublishedCmsPage(params, { query: { enabled: !isPreview() && !path.startsWith('/portal') && !path.startsWith('/sign-in') && !path.startsWith('/sign-up') && !path.endsWith('-password'), queryKey: getGetPublishedCmsPageQueryKey(params), retry: false } });
  const page = Array.isArray(query.data?.sections) ? query.data : undefined;
  const designed = !page || keepsDesign(page);
  // Runs after the page's own title effect, so CMS search settings win.
  useEffect(() => {
    if (!page || !keepsDesign(page)) return;
    if (page.seoTitle) document.title = page.seoTitle;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta && page.seoDescription) meta.content = page.seoDescription;
  }, [page]);
  return designed ? <DesignProvider sections={page?.sections ?? []}>{children}</DesignProvider> : <CmsPublicSnapshot page={page} />;
}
