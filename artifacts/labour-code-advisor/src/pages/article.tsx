import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { usePageTitle } from '@/components/blocks';
import { NewsletterForm } from '@/components/enquiry-form';
import NotFound from '@/pages/not-found';
import { ARTICLE, READINESS } from '@/data/site';

const title = 'The 50% wage rule explained with a worked CTC example';

function Article() {
  usePageTitle(title);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  const url = encodeURIComponent(window.location.origin + window.location.pathname);
  const share = 'grid min-h-10 place-items-center rounded-lg border border-line px-3 text-[13.5px] font-medium hover:border-navy';
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied('done'); } catch { setCopied('failed'); }
  };
  return (
    <article className="wrap py-10 md:py-14">
      <header className="mx-auto max-w-[840px]">
        <nav aria-label="Breadcrumb" className="mb-4 text-[13.5px] text-soft"><Link href="/insights" className="hover:underline">Insights</Link> / Labour Codes</nav>
        <h1 className="h1 !text-[clamp(2rem,1.5rem+1.9vw,2.9rem)]">{title}</h1>
        <p className="mt-5 flex items-center gap-3 text-[14.5px] text-soft"><span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-navy font-display text-xs font-bold text-white">IP</span><span><b className="text-navy">Indra Pant</b> · 12 Dec 2026 · 8 min read</span></p>
      </header>
      <div className="mx-auto mt-9 grid max-w-[1200px] gap-9 lg:grid-cols-[1fr_720px] lg:gap-14">
        <aside className="h-fit lg:sticky lg:top-[100px]">
          <nav aria-label="Contents" className="border-l-2 border-line pl-4">
            <p className="mb-1.5 text-[12px] font-bold uppercase tracking-[.08em]">Contents</p>
            {[['What counts as wages', 'wages'], ['The 50% add-back', 'add-back'], ['Worked example', 'example']].map(([l, id]) => <a key={id} href={`#${id}`} className="block py-1.5 text-[14.5px] text-body hover:text-rust">{l}</a>)}
          </nav>
          <p className="mb-2.5 mt-6 text-[14px] font-bold">Share</p>
          <div className="flex flex-wrap gap-2">
            <a className={share} target="_blank" rel="noreferrer" href={`https://www.linkedin.com/sharing/share-offsite/?url=${url}`}>LinkedIn</a>
            <a className={share} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(title)}%20${url}`}>WhatsApp</a>
            <a className={share} target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${url}`}>X</a>
            <button type="button" onClick={copy} data-testid="button-copy-link" aria-live="polite" className={share}>{copied === 'done' ? 'Copied' : copied === 'failed' ? 'Copy failed' : 'Copy'}</button>
          </div>
        </aside>
        <div className="min-w-0 text-[18px] leading-[1.75] text-body">
          <div aria-hidden="true" className="flex aspect-[2/1] items-end rounded-[20px] bg-navy px-7 pb-6 font-display text-[clamp(84px,14vw,146px)] font-bold leading-none text-orange md:px-9">50%</div>
          <section id="wages">
            <h2 className="mb-3 mt-9 text-[27px] font-bold text-navy">What counts as wages</h2>
            <p>Under the Code on Wages, “wages” has one definition across PF, gratuity, bonus and other benefits. Certain allowances are excluded – but if the excluded components exceed half of total remuneration, the excess is added back to wages.</p>
          </section>
          <section id="add-back">
            <h2 className="mb-3 mt-9 text-[27px] font-bold text-navy">The 50% add-back</h2>
            <p>For many Indian salary structures, basic pay sits at 30–40% of CTC. Those employers now see a higher wage base for statutory contributions.</p>
          </section>
          <div className="my-9 flex flex-col items-start justify-between gap-5 rounded-2xl bg-cream p-6 text-navy sm:flex-row sm:items-center">
            <div><p className="font-display text-[19px] font-bold leading-snug">Is your salary structure Code-ready?</p><p className="mt-1 text-[15px] leading-snug text-body">Get a free 30-minute review with a labour law specialist.</p></div>
            <Link href={READINESS} className="btn btn-navy btn-sm shrink-0">Book a review</Link>
          </div>
          <section id="example">
            <h2 className="mb-3 text-[27px] font-bold text-navy">Worked example</h2>
            <p>Take a total remuneration of ₹12,00,000 a year with Basic + DA at 35%. The remaining 65% is made up of excluded allowances.</p>
            <div className="tile my-5 overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-[16px]">
                <thead className="bg-mist font-display text-[15px] text-navy"><tr><th scope="col" className="px-5 py-3">Component</th><th scope="col" className="px-5 py-3 text-right">Share</th><th scope="col" className="px-5 py-3 text-right">Per year</th></tr></thead>
                <tbody>{[['Basic + DA', '35%', '₹4,20,000'], ['Excluded allowances', '65%', '₹7,80,000'], ['Added back to wages', '15%', '₹1,80,000'], ['Wages under the rule', '50%', '₹6,00,000']].map(([a, b, c], i) => <tr key={a} className={`border-t border-line ${i === 3 ? 'font-bold text-navy' : ''}`}><th scope="row" className="px-5 py-3 font-[inherit]">{a}</th><td className="px-5 py-3 text-right tabular-nums">{b}</td><td className="px-5 py-3 text-right tabular-nums">{c}</td></tr>)}</tbody>
              </table>
            </div>
            <p className="text-[15px] text-soft">Illustrative only. The effect on PF, gratuity and take-home pay depends on the full salary structure.</p>
          </section>
          <ul className="mt-8 flex flex-wrap gap-2 border-t border-line pt-6 text-[14px]">{['#CodeOnWages', '#Payroll', '#PF', '#Gratuity'].map((t) => <li key={t} className="rounded-full bg-mist px-3.5 py-1 text-navy">{t}</li>)}</ul>
          <div className="mt-8 rounded-2xl bg-mist p-6">
            <h2 className="mb-3 text-[19px] font-bold text-navy">Get monthly labour-law updates</h2>
            <NewsletterForm testId="article-newsletter" />
            <p className="mt-3 text-[13px] text-soft">By subscribing you consent to receive emails. Unsubscribe anytime.</p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  return `/insights/${slug}` === ARTICLE ? <Article /> : <NotFound />;
}
