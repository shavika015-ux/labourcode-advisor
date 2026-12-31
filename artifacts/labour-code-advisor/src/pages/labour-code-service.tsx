import { DesignSections, section } from '@/lib/design-content';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { StateNote } from '@/components/state-note';
import { Crumbs, FaqList, Packages, Reveal, scrollToId, Timeline, usePageTitle } from '@/components/blocks';
import { ProposalForm } from '@/components/enquiry-form';
import { ARTICLE, lcFaqs, lcPackages, lcSteps } from '@/data/site';

const sizes = ['Under 100 employees', '100 – 500 employees', '500 – 1,000 employees', '1,000 – 5,000 employees', '5,000+ employees'];
const needs = ['Basic + DA is below 50% of total remuneration', 'You employ fixed-term, contract or gig workers', 'You operate in more than one state', 'Your parent company needs a Code-impact report'];
const included = [
  ['Impact assessment', 'Gap analysis of pay structures, policies, registers and contracts against each Code.'],
  ['Salary restructuring', 'Redesign of CTC components for the 50% wage rule with cost impact for PF and gratuity.'],
  ['Policy & standing orders', 'Updated HR policies, appointment letters and certified standing orders.'],
  ['Registers & returns', 'Transition to electronic registers and single returns under the OSH Code.'],
  ['Employee communication', 'FAQ packs and town-hall support so employees understand the changes.'],
  ['Board / HQ report', 'A clear English summary of risk, cost and actions for leadership.'],
];

export default function LabourCodeService() {
  usePageTitle('New Labour Code implementation & salary restructuring');
  const [pkg, setPkg] = useState<string>();
  const state = new URLSearchParams(useSearch()).get('state');
  return <DesignSections sections={[
    section('hero', 'Hero & intro', { heading: "New Labour Code implementation & salary restructuring", intro: "Move your organisation from 29 old labour laws to the four Codes without payroll errors, employee disputes or inspection risk. We assess, redesign and implement – then keep you compliant.", facts: [['4–8 weeks', 'Typical implementation'], ['4 Codes', 'Wages, SS, IR, OSH'], ['All states', 'State rules mapped']] }, (c) => (<>
      <section className="bg-navy text-white">
        <div className="wrap grid gap-10 py-10 md:pb-16 md:pt-12 lg:grid-cols-[1fr_456px] lg:gap-14">
          <div>
            <Crumbs dark items={[{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: 'New Labour Code implementation' }]} />
            <h1 className="h1 !text-[clamp(2.1rem,1.5rem+2.1vw,3.1rem)]">{c.heading}</h1>
            <p className="mt-5 max-w-[620px] text-[17px] leading-[1.7] text-[#d5dee7] md:text-[18px]">{c.intro}</p>
            <dl className="mt-8 flex flex-wrap gap-x-9 gap-y-5">
              {c.facts.map(([v, l]) => <div key={l} className="flex flex-col-reverse"><dt className="text-[13.5px] text-ice">{l}</dt><dd className="font-display text-[23px] font-bold">{v}</dd></div>)}
            </dl>
          </div>
          <ProposalForm service="Labour Code implementation" sizeOptions={sizes} pkg={pkg} />
        </div>
      </section>
    </>)),
    section('state', 'State note', {}, (c) => (<>
      <StateNote service="Labour Code implementation" state={state} />
    </>)),
    section('who', 'Who needs it', { eyebrow: "Who needs it", heading: "Any employer with a salary structure built before the Codes", points: needs }, (c) => (<>
      <section className="wrap grid gap-8 py-14 md:py-[72px] lg:grid-cols-[1fr_1.75fr] lg:gap-12">
        <div><p className="eyebrow mb-2">{c.eyebrow}</p><h2 className="text-[29px] font-bold leading-[1.22] md:text-[33px]">{c.heading}</h2></div>
        <ul className="grid gap-4 sm:grid-cols-2">{c.points.map((n) => <li key={n} className="rounded-xl bg-mist p-5 font-medium leading-relaxed">{n}</li>)}</ul>
      </section>
    </>)),
    section('included', "What's included", { heading: "What's included", items: included }, (c) => (<>
      <section className="wrap pb-16 md:pb-[84px]">
        <h2 className="h2 mb-6">{c.heading}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.items.map(([t, d], i) => <Reveal key={t} delay={(i % 4) * 0.06} className="tile h-full p-6"><Check size={20} className="text-rust" /><h3 className="h3 mt-3.5">{t}</h3><p className="mt-2 text-[15px] leading-relaxed text-body">{d}</p></Reveal>)}
        </div>
      </section>
    </>)),
    section('how', 'How it works', { heading: "How it works", steps: lcSteps }, (c) => (<>
      <section className="wrap pb-16 md:pb-[84px]"><h2 className="h2 mb-6">{c.heading}</h2><Timeline steps={c.steps} /></section>
    </>)),
    section('packages', 'Indicative pricing', { heading: "Indicative pricing", packages: lcPackages }, (c) => (<>
      <section id="packages" className="wrap pb-16 md:pb-[84px]">
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between"><h2 className="h2">{c.heading}</h2><p className="text-[14.5px] text-soft">GST extra. Request a package, or book a consultation first.</p></div>
        <Packages items={c.packages} onPick={(name) => { setPkg(name); scrollToId('proposal'); }} />
      </section>
    </>)),
    section('faqs', 'FAQs', { heading: "FAQs", questions: lcFaqs }, (c) => (<>
      <section id="faqs" className="wrap grid gap-12 pb-20 md:pb-24 lg:grid-cols-[1.9fr_1fr]">
        <div><h2 className="h2 mb-3">{c.heading}</h2><FaqList items={c.questions} /></div>
        <aside>
          <h2 className="mb-4 text-[21px] font-bold">Related insights</h2>
          <div className="space-y-3.5">
            <Link href={ARTICLE} className="tile lift block p-5"><span className="text-[13px] font-semibold text-rust">Labour Codes</span><span className="mt-1 block font-display text-[17px] font-bold leading-snug">The 50% wage rule explained with a worked CTC example</span></Link>
            {[['Gratuity', 'Fixed-term employees and gratuity after one year'], ['OSH Code', 'Single registration: what changes for factories']].map(([k, t]) => <div key={k} className="tile p-5"><p className="text-[13px] font-semibold text-rust">{k}</p><p className="mt-1 font-display text-[17px] font-bold leading-snug">{t}</p></div>)}
          </div>
        </aside>
      </section>
    </>)),
  ]} />;
}
