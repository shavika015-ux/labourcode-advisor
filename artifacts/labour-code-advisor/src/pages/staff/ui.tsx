import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const panel = 'sw-panel';
export const muted = 'text-[12px] text-[#6b7d8d]';

export function Title({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-[24px] font-bold text-navy">{title}</h1><p className="mt-0.5 text-[12.5px] text-[#6b7d8d]">{sub}</p></div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const tones = {
  red: 'bg-[#fbe7e7] text-[#a11d1d]', amber: 'bg-[#fdf0dd] text-[#96560b]', green: 'bg-[#e3f4ea] text-[#1f7a45]', grey: 'bg-[#eef1f5] text-[#4b5f73]',
};
export type Tone = keyof typeof tones;
export function Chip({ tone = 'grey', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold capitalize', tones[tone])}>{children}</span>;
}

export function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={cn('rounded-full border px-3.5 py-1.5 text-[11.5px] font-bold transition-colors', active ? 'border-navy bg-navy text-white' : 'border-[#d7dfe5] bg-white text-[#41576b] hover:bg-[#f5f1e9]')}>{children}</button>;
}

export function PanelHead({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4"><h2 className="text-[14px] font-bold text-navy">{title}</h2>{children}</div>;
}

/** Shown only when a filter has no matches. */
export const Nothing = ({ children }: { children: ReactNode }) => <p className="px-4 py-6 text-center text-[12px] text-[#6b7d8d]">{children}</p>;
