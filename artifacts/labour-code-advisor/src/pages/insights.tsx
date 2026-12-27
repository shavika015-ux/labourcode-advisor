import { useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'wouter';
import { Reveal, usePageTitle } from '@/components/blocks';
import { cn } from '@/lib/utils';
import { ARTICLE, articles } from '@/data/site';

const cats = ['All', 'Labour Codes', 'EPF', 'ESI', 'Payroll', 'EOR', 'PoSH', 'CLRA', 'Minimum wages'];
const tones: Record<string, string> = { cream: 'bg-cream text-[#80450a]', tile: 'bg-tile text-navy', navy: 'bg-navy text-orange' };
const featured = { cat: 'Labour Codes', title: 'The 50% wage rule explained with a worked CTC example', text: 'How the uniform definition of wages changes PF, gratuity and take-home pay.' };

export default function Insights() {
  usePageTitle('Insights');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const match = (c: string, text: string) => (cat === 'All' || c === cat) && text.toLowerCase().includes(q.trim().toLowerCase());
  const showFeatured = match(featured.cat, `${featured.title} ${featured.text} ${featured.cat}`);
  const list = articles.filter((a) => match(a.cat, `${a.title} ${a.cat}`));
  return (
    <div className="wrap py-12 md:py-[72px]">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div><h1 className="h1 !text-[clamp(2.25rem,1.6rem+2vw,3.1rem)]">Insights</h1><p className="mt-3 text-[18px] text-body">Labour Codes, compliance and payroll – explained for employers.</p></div>
        <label className="relative w-full md:w-[370px]"><span className="sr-only">Search articles</span><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-soft" /><input type="search" data-testid="input-search-articles" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" className="field !pl-11" /></label>
      </div>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
        {cats.map((c) => <button key={c} type="button" aria-pressed={c === cat} data-testid={`button-filter-${c}`} onClick={() => setCat(c)} className={cn('min-h-10 rounded-full border px-4 text-[14px] font-semibold transition-colors', c === cat ? 'border-navy bg-navy text-white' : 'border-line hover:border-navy')}>{c}</button>)}
      </div>
      <div aria-live="polite">
        {showFeatured && (
          <Link href={ARTICLE} data-testid="link-featured-article" className="tile lift mt-9 grid overflow-hidden md:min-h-[400px] md:grid-cols-2">
            <span className="flex min-h-[230px] flex-col justify-between bg-navy p-7 md:p-10"><span className="self-start rounded-full bg-orange px-3 py-1 text-[12.5px] font-bold">Featured</span><span aria-hidden="true" className="font-display text-[84px] font-bold leading-none text-steel md:text-[120px]">50%</span></span>
            <span className="flex flex-col justify-center p-7 md:p-10">
              <span className="text-[13.5px] font-semibold text-rust">LABOUR CODES · 8 min read</span>
              <span className="mt-3 font-display text-[26px] font-bold leading-[1.22] md:text-[32px]">{featured.title}</span>
              <span className="mt-3 text-[16.5px] leading-relaxed text-rust">{featured.text}</span>
              <span className="mt-3 text-[14.5px] text-soft">Indra Pant · 12 Dec 2026</span>
            </span>
          </Link>
        )}
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a, i) => (
            <Reveal key={a.title} delay={(i % 3) * 0.06}>
              <article className="tile h-full overflow-hidden">
                <div aria-hidden="true" className={cn('flex h-[150px] items-end px-5 pb-4 font-display text-[26px] font-bold md:h-[190px]', tones[a.tone])}>{a.cat}</div>
                <div className="p-5 md:p-6"><p className="text-[13px] font-semibold text-rust">{a.cat} · {a.mins} min</p><h2 className="mt-2 text-[19px] font-bold leading-snug">{a.title}</h2><p className="mt-2.5 text-[14px] text-soft">{a.date}</p></div>
              </article>
            </Reveal>
          ))}
        </div>
        {!showFeatured && !list.length && (
          <div className="mt-9 rounded-[20px] bg-mist px-6 py-16 text-center"><h2 className="text-[25px] font-bold">No articles match that yet</h2><p className="mt-2 text-body">Try another topic, or ask a specialist directly.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" className="btn btn-navy btn-sm" onClick={() => { setQ(''); setCat('All'); }}>Show all articles</button><Link href="/contact" className="btn btn-orange btn-sm">Ask a specialist</Link></div></div>
        )}
      </div>
    </div>
  );
}
