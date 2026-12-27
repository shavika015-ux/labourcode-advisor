import { useEffect } from 'react';
import { loadFont, themeVars, useSiteSettings } from '@/lib/site-settings';

/** Applies the owner's appearance choices. Dark mode and width affect public pages only. */
export function SiteTheme({ publicPage }: { publicPage: boolean }) {
  const settings = useSiteSettings();
  const { palette, primary, accent, font, width, mode } = settings;

  useEffect(() => {
    const root = document.documentElement;
    Object.entries(themeVars(settings)).forEach(([key, value]) => root.style.setProperty(key, value));
    loadFont(font);
  }, [palette, primary, accent, font]);

  useEffect(() => {
    const root = document.documentElement;
    const widths = { standard: ['1360px', '1440px'], full: ['100%', '100%'], half: ['1040px', '1280px'] }[width] ?? ['1360px', '1440px'];
    root.style.setProperty('--site-width', widths[0]);
    root.style.setProperty('--header-width', widths[1]);
  }, [width]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('site-dark', publicPage && (mode === 'dark' || (mode === 'auto' && media.matches)));
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [mode, publicPage]);

  return null;
}
