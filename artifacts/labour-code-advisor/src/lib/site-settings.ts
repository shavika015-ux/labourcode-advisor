import { useQuery } from '@tanstack/react-query';

export interface SiteSettings {
  palette: string; primary: string; accent: string; font: string; width: 'standard' | 'full' | 'half'; mode: 'light' | 'dark' | 'auto';
  logo: string; logoDark: string; phone: string; whatsapp: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  palette: 'classic', primary: '#0f2a45', accent: '#e8912d', font: 'default', width: 'standard', mode: 'light',
  logo: '', logoDark: '', phone: '+91 95995 53911', whatsapp: '+91 95995 53911',
};

export const PALETTES: { id: string; name: string; primary: string; accent: string }[] = [
  { id: 'classic', name: 'Classic navy', primary: '#0f2a45', accent: '#e8912d' },
  { id: 'emerald', name: 'Emerald', primary: '#0f3d33', accent: '#e0a526' },
  { id: 'royal', name: 'Royal indigo', primary: '#25215c', accent: '#f08a3e' },
  { id: 'maroon', name: 'Maroon', primary: '#4a1524', accent: '#e0a23c' },
  { id: 'teal', name: 'Deep teal', primary: '#12343b', accent: '#35c2ad' },
  { id: 'graphite', name: 'Graphite blue', primary: '#1f2430', accent: '#5ea2f5' },
];

export const FONTS: Record<string, { name: string; heading: string; body: string; load?: string }> = {
  default: { name: 'Space Grotesk + Inter', heading: "'Space Grotesk', 'Inter', sans-serif", body: "'Inter', sans-serif" },
  inter: { name: 'Inter', heading: "'Inter', sans-serif", body: "'Inter', sans-serif" },
  poppins: { name: 'Poppins', heading: "'Poppins', sans-serif", body: "'Poppins', sans-serif", load: 'Poppins:wght@400;500;600;700' },
  manrope: { name: 'Manrope', heading: "'Manrope', sans-serif", body: "'Manrope', sans-serif", load: 'Manrope:wght@400;500;600;700' },
  dmsans: { name: 'DM Sans', heading: "'DM Sans', sans-serif", body: "'DM Sans', sans-serif", load: 'DM+Sans:wght@400;500;600;700' },
  lora: { name: 'Lora headings + Inter', heading: "'Lora', serif", body: "'Inter', sans-serif", load: 'Lora:wght@500;600;700' },
};

const rgb = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
export const mix = (a: string, b: string, amount: number) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * amount).toString(16).padStart(2, '0')).join('')}`;
const luminance = (value: string) => rgb(value).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

/** CSS variables for a set of choices; works on the whole page or on a preview box. */
export function themeVars(s: SiteSettings): Record<string, string> {
  // Links and small headings use the accent on white, so darken it until readable.
  let rust = s.accent;
  for (let i = 0; i < 20 && contrast(rust, '#ffffff') < 4.6; i += 1) rust = mix(rust, '#000000', 0.08);
  const font = FONTS[s.font] ?? FONTS.default;
  const colours = s.palette === 'classic'
    ? { deep: '#0b1f37', steel: '#1c3b5b', rust: '#a55c0b', cream: '#fcf0e1' }
    : { deep: mix(s.primary, '#000000', 0.22), steel: mix(s.primary, '#ffffff', 0.1), rust, cream: mix(s.accent, '#ffffff', 0.87) };
  return {
    '--color-navy': s.primary, '--color-orange': s.accent,
    ...Object.fromEntries(Object.entries(colours).map(([k, v]) => [`--color-${k}`, v])),
    '--font-display': font.heading, '--app-font-sans': font.body,
  };
}

export function loadFont(id: string) {
  const load = FONTS[id]?.load;
  if (!load || document.getElementById(`font-${id}`)) return;
  const link = document.createElement('link');
  link.id = `font-${id}`;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${load}&display=swap`;
  document.head.appendChild(link);
}

const CACHE = 'lca-site-settings';
/** Last known settings, so a reload does not flash the default look. */
function cached(): SiteSettings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(CACHE) ?? '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const SITE_QUERY_KEY = ['site-settings'];

export function useSiteSettings() {
  const query = useQuery({
    queryKey: SITE_QUERY_KEY,
    queryFn: async (): Promise<SiteSettings> => {
      const response = await fetch('/api/cms/public/site');
      if (!response.ok) throw new Error('Settings unavailable');
      const settings = { ...DEFAULT_SETTINGS, ...(await response.json()) };
      try { localStorage.setItem(CACHE, JSON.stringify(settings)); } catch { /* storage may be blocked */ }
      return settings;
    },
    placeholderData: cached,
    staleTime: 60_000,
  });
  const settings = query.data ?? DEFAULT_SETTINGS;
  return {
    ...settings,
    loaded: !query.isPlaceholderData && query.isSuccess,
    phoneHref: `tel:+${settings.phone.replace(/\D/g, '')}`,
    whatsappHref: `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`,
  };
}
