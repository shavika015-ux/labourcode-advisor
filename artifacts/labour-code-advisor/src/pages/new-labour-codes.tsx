import { DesignSections, section } from '@/lib/design-content';
import { Link } from 'wouter';
import { Crumbs, FaqList, Reveal, usePageTitle } from '@/components/blocks';
import { cn } from '@/lib/utils';
import { ARTICLE, codes, codesFaqs } from '@/data/site';

const changes = [
  ['Uniform definition of wages', 'Excluded allowances above 50% of remuneration are counted as wages.'],
  ['Fixed-term employment', 'Parity of benefits with permanent staff, including pro-rata gratuity.'],
  ['Gig & platform workers', 'New social security contributions by aggregators.'],
  ['Single registration & returns', 'One registration, licence and return under the OSH Code.'],
  ['Working hours flexibility', 'Weekly hour limits with state rules on daily hours and overtime.'],
  ['Higher thresholds', 'Changes to standing orders and retrenchment approval thresholds.'],
];

export default function NewLabourCodes() {
  usePageTitle('The New Labour Codes, explained for employers');
  return <DesignSections sections={[
    section('hero', 'Introduction', { heading: "The New Labour Codes, explained for employers", intro: "29 central labour laws are consolidated into four Codes. Here is what changes for wages, social security, industrial relations and workplace safety – and what you need to do." }, (c) => (<>
      <section className="bg-mist">
        <div className="wrap grid items-end gap-9 py-12 md:py-[72px] lg:grid-cols-[1fr_430px] lg:gap-16">
          <div>
            <Crumbs items={[{ label: 'Home', href: '/' }, { label: 'New Labour Codes' }]} />
            <h1 className="h1 max-w-[680px]">{c.heading}</h1>
            <p className="mt-5 max-w-[720px] text-[18px] leading-[1.65] text-body">{c.intro}</p>
          </div>
          <nav aria-label="On this hub" className="tile p-6">
            <p className="mb-2 text-[12.5px] font-bold uppercase tracking-[.08em]">On this hub</p>
            {[['The four Codes', 'four-codes'], ['Key changes', 'key-changes'], ['Salary restructuring guide', 'salary-guide'], ['FAQs', 'faqs']].map(([l, id]) => <a key={id} href={`#${id}`} className="ulink block w-fit py-1.5 !font-normal">{l}</a>)}
          </nav>
        </div>
      </section>
    </>)),
    section('codes', 'The four Codes', { codes }, (c) => (<>
      <section id="four-codes" aria-label="The four Codes" className="wrap grid gap-5 py-14 sm:grid-cols-2 md:py-[72px] lg:grid-cols-4">
        {c.codes.map((c, i) => (
          <div key={c.id} id={c.id}>
            <Reveal delay={i * 0.07} className={cn('tile flex h-full flex-col border-t-4 p-6 md:p-7', i % 2 ? 'border-t-orange' : 'border-t-navy')}>
              <p className="text-[13px] font-semibold text-soft">{c.year}</p>
              <h2 className="mt-2 text-[21px] font-bold leading-snug">{c.name}</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-rust">{c.text}</p>
              <p className="mt-3 text-[13px] leading-relaxed text-soft">{c.replaces}</p>
              {i === 0 ? <Link href={ARTICLE} className="mt-auto pt-5 text-[15px] font-semibold hover:underline">Read the guide →</Link> : <a href="#key-changes" className="mt-auto pt-5 text-[15px] font-semibold hover:underline">See key changes →</a>}
            </Reveal>
          </div>
        ))}
      </section>
    </>)),
    section('changes', 'Key changes', { heading: "Key changes for employers", changes }, (c) => (<>
      <section id="key-changes" className="wrap grid gap-6 pb-16 md:pb-20 lg:grid-cols-[1fr_1.75fr] lg:gap-14">
        <h2 className="h2 max-w-[340px]">{c.heading}</h2>
        <ol>{c.changes.map(([t, d], i) => <li key={t} className="border-b border-line py-5 first:pt-2"><Reveal className="flex gap-6 md:gap-8"><span className="font-display text-[17px] font-bold text-rust">0{i + 1}</span><div><h3 className="!font-sans text-[17.5px] font-semibold !tracking-normal">{t}</h3><p className="mt-1 text-[16px] text-body">{d}</p></div></Reveal></li>)}</ol>
      </section>
    </>)),
    section('salary', 'Salary restructuring', { eyebrow: "Salary restructuring guide", heading: "Check your CTC against the 50% wage rule", text: "Send us a sample salary structure and we will check it against the rule, then model the cost impact on PF and gratuity across your workforce.", button: "Ask for a CTC check", exampleTitle: "Example: ₹12,00,000 CTC", exampleNote: "Illustrative only. The cost change depends on your salary structure and how you cap contributions.", exampleRows: [['Basic + DA (current)', '35%'], ['Basic + DA (Code-compliant)', '50%'], ['Employer PF change / yr', 'We model this'], ['Gratuity provision change', 'We model this']] }, (c) => (<>
      <section id="salary-guide" className="wrap">
        <div className="on-dark grid items-center gap-9 rounded-3xl bg-navy p-6 text-white md:p-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow mb-3">{c.eyebrow}</p>
            <h2 className="h2">{c.heading}</h2>
            <p className="mt-4 text-[16.5px] leading-[1.7] text-ice">{c.text}</p>
            <div className="mt-7 flex flex-wrap items-center gap-6"><Link href="/contact?topic=CTC%20%26%20salary%20structure" className="btn btn-orange" data-testid="link-ctc-check">{c.button}</Link><Link href="/services/labour-code-implementation" className="font-semibold underline underline-offset-4">Implementation service →</Link></div>
          </div>
          <div className="rounded-[20px] bg-white p-6 text-navy md:p-7">
            <h3 className="mb-2 text-[17px] font-bold">{c.exampleTitle}</h3>
            <dl>{c.exampleRows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3.5 text-[15px]"><dt className="text-body">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl>
            <p className="mt-4 text-[13px] text-soft">{c.exampleNote}</p>
          </div>
        </div>
      </section>
    </>)),
    section('faqs', 'FAQs', { heading: "Labour Code FAQs", questions: codesFaqs }, (c) => (<>
      <section id="faqs" className="wrap py-16 md:py-[84px]"><div className="max-w-[880px]"><h2 className="h2 mb-3">{c.heading}</h2><FaqList items={c.questions} /></div></section>
    </>)),
  ]} />;
}
