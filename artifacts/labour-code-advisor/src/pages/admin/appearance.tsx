import { useState, type CSSProperties, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import {
  contrast, DEFAULT_SETTINGS, FONTS, loadFont, PALETTES, SITE_QUERY_KEY, themeVars, useSiteSettings, type SiteSettings,
} from '@/lib/site-settings';
import { Logo } from '@/components/header';
import { CustomLogo } from '@/components/custom-logo';
import { Title } from '../staff/ui';
import { label } from './common';

/** Shrinks any image to a small PNG so it loads fast everywhere. */
async function toLogo(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth || 480;
    const height = image.naturalHeight || 160;
    for (const size of [1, 0.75, 0.5]) {
      const scale = Math.min(1, (480 * size) / width, (160 * size) / height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/png');
      if (data.length <= 120_000) return data;
    }
    throw new Error('This image is too detailed. Please use a simpler logo file.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

const WIDTHS = [['standard', 'Standard', 'Current layout'], ['full', 'Full width', 'Uses the whole screen'], ['half', 'Half (boxed)', 'Narrow, centred content']] as const;
const MODES = [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Follow visitor’s device']] as const;

const Card = ({ title, children }: { title: string; children: ReactNode }) => <section className="sw-panel p-4"><h2 className="mb-3 text-[14px] font-bold text-navy">{title}</h2>{children}</section>;
const choice = (active: boolean) => cn('rounded-xl border-2 p-3 text-left text-[12px] font-bold text-navy', active ? 'border-orange bg-[#fdf6ea]' : 'border-[#e3e8ec] bg-white');

export function Appearance() {
  const saved = useSiteSettings();
  const client = useQueryClient();
  const [draft, setDraft] = useState<SiteSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!saved.loaded && !draft) return <p role="status" className="sw-panel p-6 text-sm">Loading appearance…</p>;
  const { loaded, phoneHref, whatsappHref, ...current } = saved;
  const value = draft ?? current;
  const change = (changes: Partial<SiteSettings>) => { setMessage(null); setDraft({ ...value, ...changes }); };
  const weak = contrast(value.primary, '#ffffff') < 4.5 ? 'The main colour is too light for white text. Pick a darker one.'
    : contrast(value.accent, value.primary) < 3 ? 'The highlight colour is too close to the main colour. Pick a brighter one.' : '';

  const upload = (key: 'logo' | 'logoDark') => async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type) || file.size > 3_000_000) return setMessage({ ok: false, text: 'Choose a PNG, JPG, WEBP or SVG under 3 MB.' });
    try {
      change({ [key]: await toLogo(file) });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'That image could not be read.' });
    }
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const response = await fetch('/api/admin/site', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }).catch(() => null);
    if (response?.ok) {
      await client.invalidateQueries({ queryKey: SITE_QUERY_KEY });
      setDraft(null);
      setMessage({ ok: true, text: 'Saved. The website now uses these settings.' });
    } else {
      setMessage({ ok: false, text: (await response?.json().catch(() => null))?.error ?? 'The settings were not saved. Please try again.' });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={save}>
      <Title title="Appearance & contact" sub="Changes go live for all visitors when you save">
        <button type="button" className="sw-button" onClick={() => change({ ...DEFAULT_SETTINGS, phone: value.phone, whatsapp: value.whatsapp })}>Restore original design</button>
        <button type="button" className="sw-button" disabled={!draft} onClick={() => { setDraft(null); setMessage(null); }}>Discard changes</button>
        <button type="submit" className="sw-button sw-button-primary" disabled={!draft || busy || Boolean(weak)} data-testid="button-save-appearance">{busy ? 'Saving…' : 'Save & publish'}</button>
      </Title>
      {message && <p role={message.ok ? 'status' : 'alert'} className={cn('mb-3 text-[12.5px] font-bold', message.ok ? 'text-[#1f7a45]' : 'text-[#a11d1d]')}>{message.text}</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <Card title="Colour palette">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PALETTES.map((p) => <button key={p.id} type="button" aria-pressed={value.palette === p.id} className={choice(value.palette === p.id)} onClick={() => change({ palette: p.id, primary: p.primary, accent: p.accent })} data-testid={`button-palette-${p.id}`}><span aria-hidden="true" className="mb-2 flex gap-1"><span className="size-6 rounded-md" style={{ background: p.primary }} /><span className="size-6 rounded-md" style={{ background: p.accent }} /></span>{p.name}</button>)}
              <button type="button" aria-pressed={value.palette === 'custom'} className={choice(value.palette === 'custom')} onClick={() => change({ palette: 'custom' })} data-testid="button-palette-custom"><span aria-hidden="true" className="mb-2 block h-6 w-[52px] rounded-md" style={{ background: 'conic-gradient(#e14,#fa0,#2b6,#27d,#a3c,#e14)' }} />Custom</button>
            </div>
            {value.palette === 'custom' && <div className="mt-3 flex flex-wrap gap-4">{([['primary', 'Main colour'], ['accent', 'Highlight colour']] as const).map(([key, name]) => <label key={key} className={label}>{name}<span className="mt-1 flex items-center gap-2"><input type="color" className="h-9 w-14 cursor-pointer" value={value[key]} onChange={(e) => change({ [key]: e.target.value })} data-testid={`input-colour-${key}`} /><code className="text-[12px]">{value[key]}</code></span></label>)}</div>}
            {weak && <p role="alert" className="mt-2 text-[12px] font-bold text-[#a11d1d]">{weak}</p>}
          </Card>
          <Card title="Font">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(FONTS).map(([id, font]) => { loadFont(id); return <button key={id} type="button" aria-pressed={value.font === id} className={choice(value.font === id)} onClick={() => change({ font: id })} data-testid={`button-font-${id}`}><span className="block text-[22px]" style={{ fontFamily: font.heading }}>Aa</span>{font.name}</button>; })}</div>
          </Card>
          <Card title="Page width">
            <div className="grid grid-cols-3 gap-2">{WIDTHS.map(([id, name, note]) => <button key={id} type="button" aria-pressed={value.width === id} className={choice(value.width === id)} onClick={() => change({ width: id })} data-testid={`button-width-${id}`}>{name}<span className="block text-[11px] font-normal text-[#6b7d8d]">{note}</span></button>)}</div>
          </Card>
          <Card title="Light or dark">
            <div className="grid grid-cols-3 gap-2">{MODES.map(([id, name]) => <button key={id} type="button" aria-pressed={value.mode === id} className={choice(value.mode === id)} onClick={() => change({ mode: id })} data-testid={`button-mode-${id}`}>{name}</button>)}</div>
          </Card>
          <Card title="Logo">
            <div className="grid gap-3 sm:grid-cols-2">{([['logo', 'For light backgrounds', false], ['logoDark', 'For dark backgrounds (optional)', true]] as const).map(([key, name, dark]) => (
              <div key={key}>
                <p className={label}>{name}</p>
                <div className={cn('mt-1 flex h-16 items-center justify-center rounded-lg border border-[#e3e8ec]', dark ? 'bg-navy' : 'bg-white')}>{value[key] ? <CustomLogo light={dark} logo={dark ? '' : value.logo} logoDark={dark ? value.logoDark : ''} /> : <span className={cn('text-[11px]', dark ? 'text-ice' : 'text-[#6b7d8d]')}>{dark && value.logo ? 'Uses the light-background logo' : 'Original logo'}</span>}</div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label={`Upload logo ${name.toLowerCase()}`} className="mt-2 block w-full text-[11px]" onChange={(e) => void upload(key)(e)} data-testid={`input-${key}`} />
                {value[key] && <button type="button" className="mt-1 text-[11px] font-bold text-rust underline" onClick={() => change({ [key]: '' })}>Remove</button>}
              </div>
            ))}</div>
            <p className="mt-2 text-[11.5px] text-[#6b7d8d]">A wide logo with a transparent background looks best.</p>
          </Card>
          <Card title="Contact numbers">
            <div className="grid gap-3 sm:grid-cols-2">{([['phone', 'Contact number'], ['whatsapp', 'WhatsApp number']] as const).map(([key, name]) => <label key={key} className={label}>{name}<input type="tel" required pattern="\+[0-9 \(\)\-]{7,24}" title="Start with + and the country code, for example +91 98765 43210" className="sw-field mt-1" value={value[key]} onChange={(e) => change({ [key]: e.target.value })} data-testid={`input-${key}`} /></label>)}</div>
            <p className="mt-2 text-[11.5px] text-[#6b7d8d]">Include the country code, for example +91.</p>
          </Card>
        </div>
        <div className="xl:sticky xl:top-4">
          <p className="mb-2 text-[11.5px] font-bold text-[#6b7d8d]">Preview</p>
          <div className={cn('overflow-hidden rounded-xl border border-[#dfe5e9] bg-white', value.mode === 'dark' && 'site-dark')} style={{ ...themeVars(value), fontFamily: 'var(--app-font-sans)' } as CSSProperties} data-testid="appearance-preview">
            <div className="bg-navy px-4 py-1.5 text-[11px] text-white">{value.phone} · WhatsApp {value.whatsapp}</div>
            <div className="flex items-center justify-between border-b border-line bg-white px-4 py-3">
              {value.logo || value.logoDark ? <CustomLogo logo={value.logo} logoDark={value.logoDark} /> : <Logo />}
              <span className="rounded-lg bg-orange px-3 py-1.5 text-[11px] font-bold text-navy">Book a consultation</span>
            </div>
            <div className="bg-mist px-4 py-6">
              <div className={cn('mx-auto', value.width === 'half' && 'max-w-[70%]', value.width === 'standard' && 'max-w-[90%]')}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-rust">Labour law compliance</p>
                <h3 className="mt-1 font-display text-[22px] font-bold leading-tight text-navy">New Labour Codes, handled for you</h3>
                <p className="mt-2 text-[12.5px] text-body">This is how headings, text and buttons will look.</p>
                <div className="mt-3 flex gap-2"><span className="rounded-lg bg-navy px-3 py-2 text-[11px] font-bold text-white">Our services</span><span className="rounded-lg bg-cream px-3 py-2 text-[11px] font-bold text-navy">Free tools</span></div>
              </div>
            </div>
            <div className="bg-deep px-4 py-3 text-[11px] text-ice">Footer · {value.phone}</div>
          </div>
        </div>
      </div>
    </form>
  );
}
