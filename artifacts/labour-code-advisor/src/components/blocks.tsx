import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import type { QA, ServicePackage, Step } from '@/data/service-details';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title.includes('Labour Code Advisor') ? title : `${title} | Labour Code Advisor`;
  }, [title]);
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.7, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to the number inside a string such as "4,000+" or "4.5 ★". */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const match = value.match(/[\d,.]+/);
    if (!inView || reduced || !match) return;
    const target = Number(match[0].replace(/,/g, ''));
    const decimals = match[0].includes('.') ? 1 : 0;
    const controls = animate(0, target, {
      duration: 1.3,
      ease: 'easeOut',
      onUpdate: (n) => setShown(value.replace(match[0], n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))),
      onComplete: () => setShown(value),
    });
    return () => { controls.stop(); setShown(value); };
  }, [inView, reduced, value]);
  return (
    <span ref={ref}>
      <span aria-hidden="true" className="tabular-nums">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

export function StatsStrip({ items }: { items: string[][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
      {items.map(([v, l]) => (
        <div key={l} className="flex flex-col-reverse justify-end border-l-[3px] border-orange pl-[18px]">
          <dt className="mt-1 text-sm text-soft">{l}</dt>
          <dd className="font-display text-3xl font-bold leading-tight md:text-[42px]"><CountUp value={v} /></dd>
        </div>
      ))}
    </dl>
  );
}

export function Squares({ className, size = 120 }: { className?: string; size?: number }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute grid grid-cols-2', className)} style={{ gap: size * 0.093 }}>
      {['bg-steel/60', 'bg-orange', 'bg-steel/60', 'bg-steel/60'].map((c, i) => (
        <span key={i} className={c} style={{ width: size, height: size, borderRadius: size * 0.2 }} />
      ))}
    </div>
  );
}

export function CtaBand({ title, text }: { title: string; text: string }) {
  return (
    <Reveal className="wrap">
      <div className="on-dark relative overflow-hidden rounded-3xl bg-navy px-6 py-10 text-white md:px-16 md:py-16">
        <Squares className="-right-2 top-[92px] hidden xl:grid" size={120} />
        <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between xl:pr-[260px]">
          <div className="max-w-[600px]">
            <h2 className="h2">{title}</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-ice">{text}</p>
          </div>
          <Link href="/contact" data-testid="link-cta-book" className="btn btn-orange shrink-0">Book a consultation</Link>
        </div>
      </div>
    </Reveal>
  );
}

export function FaqList({ items, openFirst }: { items: QA[]; openFirst?: boolean }) {
  const uid = useId();
  const [open, setOpen] = useState<number | null>(openFirst ? 0 : null);
  return (
    <div>
      {items.map((item, i) => (
        <div key={item.q} className="border-b border-line">
          <h3 className="!font-sans !tracking-normal">
            <button
              type="button" data-testid={`button-faq-${i}`} aria-expanded={open === i} aria-controls={`${uid}-${i}`}
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-baseline gap-2.5 py-5 text-left text-[17px] font-semibold hover:text-rust"
            >
              <span aria-hidden="true" className={cn('text-[11px] transition-transform duration-200', open === i && 'rotate-90')}>▶</span>
              {item.q}
            </button>
          </h3>
          <div id={`${uid}-${i}`} className={cn('acc', open === i && 'open')}>
            <div><p className="max-w-[70ch] pb-5 pl-5 text-[16px] leading-relaxed text-body">{item.a}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <div>
      <motion.div aria-hidden="true" className="mb-5 hidden h-[3px] origin-left lg:flex" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: 'easeOut' }}>
        <span className="w-2/5 bg-navy" /><span className="flex-1 bg-orange" />
      </motion.div>
      <ol className="grid gap-7 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
        {steps.map((s, i) => (
          <li key={s.title} className="border-l-[3px] border-orange pl-4 lg:border-0 lg:pl-0">
            <Reveal delay={i * 0.07}>
              <p className="text-[12.5px] font-bold text-rust">STEP {i + 1} · {s.when}</p>
              <h3 className="h3 mt-1.5">{s.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-body">{s.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Price for each tier, in the order packages are listed. */
export const PACKAGE_PRICES = ['₹3,500', '₹4,500', '₹6,500'];

export function Packages({ items, onPick, buy }: { items: ServicePackage[]; onPick: (name: string) => void; buy?: string }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {items.map((p, i) => (
        <Reveal key={p.name} delay={i * 0.07} className="h-full">
          <div className={cn('lift flex h-full flex-col rounded-[20px] border p-7', p.popular ? 'border-navy bg-navy text-white' : 'border-line bg-white')}>
            {p.popular && <span className="mb-3 self-start rounded-full bg-orange px-3 py-1 text-xs font-bold text-navy">Most popular</span>}
            <h3 className="text-[21px] font-bold">{p.name}</h3>
            <p className={cn('mt-1.5 text-[15px]', p.popular ? 'text-ice' : 'text-soft')}>{p.forWho}</p>
            <p className={cn('mt-4 font-display text-[32px] font-bold leading-none', p.popular ? 'text-orange' : 'text-navy')} data-testid={`text-package-price-${i}`}>{PACKAGE_PRICES[i]}</p>
            <ul className={cn('mb-7 mt-4 space-y-2.5 text-[15px]', p.popular ? 'text-white' : 'text-body')}>
              {p.items.map((t) => <li key={t} className="flex gap-2"><span aria-hidden="true">✓</span>{t}</li>)}
            </ul>
            <button type="button" data-testid={`button-package-${i}`} onClick={() => onPick(p.name)} className={cn('btn btn-sm mt-auto w-full', p.popular ? 'btn-orange' : 'btn-soft')}>
              Request this package
            </button>
            {buy && <Link href={`/buy?service=${encodeURIComponent(buy)}&tier=${i}`} data-testid={`link-buy-package-${i}`} className={cn('mt-3 text-center text-[14px] font-bold underline underline-offset-4', p.popular ? 'text-orange' : 'text-rust')}>Buy this package</Link>}
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function Crumbs({ items, dark }: { items: { label: string; href?: string }[]; dark?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('mb-5 text-[13.5px]', dark ? 'text-ice' : 'text-soft')}>
      <ol className="flex flex-wrap gap-x-1.5 gap-y-1">
        {items.map((c, i) => (
          <li key={c.label} className="flex gap-1.5">
            {c.href ? <Link href={c.href} className="hover:underline">{c.label}</Link> : <span aria-current="page" className={dark ? 'text-white' : 'text-navy'}>{c.label}</span>}
            {i < items.length - 1 && <span aria-hidden="true">/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ block: 'start' });
}
