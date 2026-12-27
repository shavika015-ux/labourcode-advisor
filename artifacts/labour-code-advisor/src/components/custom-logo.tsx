import { cn } from '@/lib/utils';

/**
 * The uploaded logo. `light` means a dark background. Without a dark-background version, the normal logo sits on a
 * white chip there. On pages that follow the dark website theme, CSS swaps between the two.
 */
export function CustomLogo({ light, logo, logoDark }: { light?: boolean; logo: string; logoDark: string }) {
  const image = (onDark: boolean, extra?: string) => {
    const chip = (onDark && !logoDark) || (!onDark && !logo);
    return <img src={onDark ? logoDark || logo : logo || logoDark} alt="Labour Code Advisor" className={cn('h-10 w-auto max-w-[180px] object-contain', chip && (onDark ? 'rounded-lg bg-[#fff] p-1' : 'rounded-lg bg-navy p-1'), extra)} />;
  };
  return light ? image(true) : <>{image(false, 'logo-on-light')}{image(true, 'logo-on-dark')}</>;
}
