import { useState } from 'react';
import { ArrowDown, ArrowUp, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { label } from './common';

/** Builds an edit form from the shape of a section's current content. */
const NAMES: Record<string, string> = {
  design: 'Slider design', autoplay: 'Change slides automatically', secondsPerSlide: 'Time per slide (seconds)', showArrows: 'Show arrows',
  tab: 'Name in the slide bar', pill: 'Small label', title: 'Heading', accent: 'Heading (orange part)', lead: 'Text', more: 'Extra text on large screens',
  primaryText: 'First button', primaryLink: 'First button opens', secondaryText: 'Second button', secondaryLink: 'Second button opens',
  picture: 'Picture card', image: 'Slide image', imageFocus: 'Part of the image to keep in view', imageAlt: 'Describe the image (for screen readers)',
  tileText: 'Text in the orange tile (empty shows the slide number)', ownImage_caption: 'Caption (optional)', eyebrow: 'Small label above heading', background: 'Background colour',
};
const OPTIONS: Record<string, string[]> = {
  design: ['Text and picture card', 'Photo tiles'], picture: ['Readiness score', 'EOR monthly cost', 'Four Codes tiles', 'My own image'],
  imageFocus: ['center', 'top', 'bottom', 'left', 'right'], background: ['default', 'white', 'light grey', 'cream'],
};
const COLUMNS: Record<string, string[]> = {
  'quick-links.cards': ['Icon or short text', 'Title', 'Text', 'Page it opens'], 'services.cards': ['Number or tag', 'Title', 'Text', 'Page it opens'], 'services.mobileCards': ['Title', 'Text', 'Page it opens'],
  'audiences.cards': ['Label', 'Title', 'Text', 'Button text', 'Page it opens'], 'process.steps': ['Title', 'Text'], 'stories.stories': ['Initials', 'Name', 'Role and company', 'Quote'],
  numbers: ['Number', 'Label'], facts: ['Value', 'Label'], readiness_checklist: ['Item', 'Status'], eor_costRows: ['Item', 'Amount'], codes_tiles: ['Title', 'Text'], exampleRows: ['Label', 'Value'],
  'team.members': ['Initials', 'Name', 'Role'], 'compare.rows': ['Point', 'Our EOR', 'Own subsidiary'], 'calendar.rows': ['Date', 'Task', 'Status'], 'steps.steps': ['Title', 'Text', 'When'], default: ['Title', 'Text'],
};
const ORDER = ['image', 'imageFocus', 'imageAlt', 'tileText', 'pill', 'title', 'accent', 'lead', 'more', 'primaryText', 'primaryLink', 'secondaryText', 'secondaryLink', 'picture'];
export const fieldName = (key: string) => NAMES[key] ?? key.replace(/^(readiness|eor|codes|ownImage)_/, '').replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (_, c) => ' ' + c.toLowerCase());

type Value = any;
interface Props { path: string; name: string; value: Value; sample: Value; design?: string; onChange: (v: Value) => void }

const isLink = (key: string) => /(link|href)$/i.test(key) || key === 'Page it opens' || key === 'path';

/** Shrinks an uploaded picture so it can be stored with the page. */
async function compress(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL('image/webp', 0.8);
  // Some browsers cannot write WebP and fall back to a much larger PNG.
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.8);
}

export function ImageField({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className={label}>{name}
      {value && <img src={value} alt="" className="mt-1 max-h-24 rounded-lg border border-[#e3e8ec]" />}
      <div className="mt-1 flex gap-2">
        <label className="sw-button cursor-pointer">Choose image<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try { onChange(await compress(file)); } catch { window.alert('That image could not be read. Use a JPG, PNG or WebP file.'); }
        }} /></label>
        {value && <button type="button" className="sw-button" onClick={() => onChange('')}>Remove</button>}
      </div>
    </div>
  );
}

function Lines({ name, value, onChange }: { name: string; value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join('\n'));
  return <label className={label}>{name} <span className="font-normal text-[#788794]">one per line</span><textarea className="sw-field mt-1 min-h-24" value={text} onChange={(e) => { setText(e.target.value); onChange(e.target.value.split('\n').map((v) => v.trim()).filter(Boolean)); }} /></label>;
}

function List({ path, name, value, sample, design, onChange }: Props) {
  const [open, setOpen] = useState(-1);
  const items = value as Value[];
  const tuple = Array.isArray(items[0] ?? sample?.[0]);
  const columns = COLUMNS[path] ?? COLUMNS[path.split('.').pop()!] ?? COLUMNS.default;
  const template = items[0] ?? sample?.[0] ?? (path.endsWith('logos') ? { name: '', logo: '' } : '');
  const blank = () => tuple ? Array((template as string[]).length || columns.length).fill('') : Object.fromEntries(Object.entries(template as object).map(([k, v]) => [k, typeof v === 'string' && !/^(readiness|eor|codes)_/.test(k) ? (OPTIONS[k]?.[0] ?? '') : v]));
  const set = (i: number, v: Value) => onChange(items.map((x, n) => (n === i ? v : x)));
  const move = (i: number, by: number) => { const next = [...items]; if (!next[i + by]) return; [next[i], next[i + by]] = [next[i + by], next[i]]; onChange(next); setOpen(i + by); };
  const summary = (item: Value) => (tuple ? item[1] || item[0] : item.pill || item.title || item.name || item.label || item.q || Object.values(item).find((v) => typeof v === 'string' && v)) || 'New item';
  return (
    <div>
      <p className={cn(label, 'flex justify-between')}><span>{name}</span><span className="font-normal">{items.length}</span></p>
      <div className="mt-1 space-y-1.5">
        {items.map((item, i) => (
          <div key={i} className="rounded-lg border border-[#dfe5e9] bg-white">
            <div className="flex items-center gap-1 px-2.5 py-2">
              <button type="button" aria-expanded={open === i} className="min-w-0 flex-1 truncate text-left text-[12px] font-bold text-navy" onClick={() => setOpen(open === i ? -1 : i)}>{i + 1} {String(summary(item))}</button>
              <button type="button" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={13} /></button>
              <button type="button" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={13} /></button>
              <button type="button" aria-label="Open" onClick={() => setOpen(open === i ? -1 : i)}>{open === i ? <Minus size={13} /> : <Plus size={13} />}</button>
            </div>
            {open === i && (
              <div className="space-y-2.5 border-t border-[#edf0f2] p-2.5">
                {tuple
                  ? Array.from({ length: Math.max((item as string[]).length, ((sample?.[0] ?? item) as string[]).length) }, (_, c) => <Field key={c} path={path + '.' + c} name={columns[c] ?? 'Field ' + (c + 1)} value={(item as string[])[c] ?? ''} sample="" onChange={(v) => { const row = [...(item as string[])]; row[c] = v; set(i, row.map((x) => x ?? '')); }} />)
                  : <Fields path={path} value={item} sample={sample?.[0] ?? item} design={design} onChange={(v) => set(i, v)} />}
                <button type="button" className="text-[11px] font-bold text-rust underline" onClick={() => { onChange(items.filter((_, n) => n !== i)); setOpen(-1); }}>Remove</button>
              </div>
            )}
          </div>
        ))}
        <button type="button" className="sw-button w-full !border-dashed" onClick={() => { onChange([...items, blank()]); setOpen(items.length); }}>+ Add</button>
      </div>
    </div>
  );
}

export function Field(props: Props) {
  const { path, name, value, sample, onChange } = props;
  const key = path.split('.').pop()!;
  if (typeof value === 'boolean') return <label className="flex items-center justify-between gap-3 text-[12px] font-bold text-navy">{name}<input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /></label>;
  if (typeof value === 'number') return <label className={label}>{name}<input type="number" min={2} className="sw-field mt-1" value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
  if (Array.isArray(value)) {
    const first = value[0] ?? sample?.[0];
    return typeof first === 'string' ? <Lines name={name} value={value} onChange={onChange} /> : <List {...props} />;
  }
  if (value && typeof value === 'object') return <Fields path={path} value={value} sample={sample} onChange={onChange} />;
  if (OPTIONS[key]) return <label className={label}>{name}<select className="sw-field mt-1 capitalize" value={value} onChange={(e) => onChange(e.target.value)}>{OPTIONS[key].map((o) => <option key={o}>{o}</option>)}</select></label>;
  if (key === 'image' || key === 'logo') return <ImageField name={key === 'logo' ? 'Logo' : name} value={value ?? ''} onChange={onChange} />;
  const long = String(value ?? '').length > 48 || /^(text|lead|intro|body|overview|quote|note|a)$/i.test(key) || name === 'Text' || name === 'Quote';
  return <label className={label}>{name}{long && !isLink(key) && !isLink(name)
    ? <textarea className="sw-field mt-1 min-h-20" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    : <input className="sw-field mt-1" list={isLink(key) || isLink(name) ? 'cms-links' : undefined} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}</label>;
}

export function Fields({ path, value, sample, design, onChange }: { path: string; value: Record<string, Value>; sample: Record<string, Value>; design?: string; onChange: (v: Record<string, Value>) => void }) {
  const look = design ?? (typeof value.design === 'string' ? value.design : undefined);
  const photo = look === 'Photo tiles';
  const picture = value.picture as string | undefined;
  const visible = (key: string) => {
    if (picture === undefined) return true;
    if (['image', 'imageFocus', 'imageAlt'].includes(key)) return photo || picture === 'My own image';
    if (key === 'tileText') return photo;
    if (key === 'picture') return !photo;
    const group = key.match(/^(readiness|eor|codes|ownImage)_/)?.[1];
    return !group || (!photo && picture === { readiness: 'Readiness score', eor: 'EOR monthly cost', codes: 'Four Codes tiles', ownImage: 'My own image' }[group]);
  };
  const rank = (key: string) => (picture === undefined ? 0 : ORDER.indexOf(key) < 0 ? 100 : ORDER.indexOf(key));
  return <div className="space-y-3">{Object.keys(value).filter(visible).sort((a, b) => rank(a) - rank(b)).map((key) => (
    <Field key={key} path={path + '.' + key} name={fieldName(key)} value={value[key]} sample={sample?.[key]} design={look} onChange={(v) => onChange({ ...value, [key]: v })} />
  ))}</div>;
}
