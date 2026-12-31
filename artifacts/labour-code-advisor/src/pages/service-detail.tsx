import { DesignSections, section } from '@/lib/design-content';
import { useEffect, useState } from 'react';
import { Link, Redirect, useLocation, useParams, useSearch } from 'wouter';
import { Crumbs, CtaBand, FaqList, Packages, Reveal, scrollToId, Squares, StatsStrip, Timeline, usePageTitle } from '@/components/blocks';
import { ProposalForm } from '@/components/enquiry-form';
import { StateNote } from '@/components/state-note';
import LabourCodeService from '@/pages/labour-code-service';
import NotFound from '@/pages/not-found';
import { cn } from '@/lib/utils';
import { serviceDetails, type ServiceDetail } from '@/data/service-details';
import { allServices, serviceByCode, serviceHref, STATES, type Service } from '@/data/site';

const tabs = [['overview', 'Overview'], ['included', "What's included"], ['how', 'How it works'], ['documents', 'Documents'], ['packages', 'Packages'], ['faqs', 'FAQs']];
const serviceNames = allServices.map((s) => s.name);

function SectionTabs() {
  const [active, setActive] = useState('overview');
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-25% 0px -65% 0px' },
    );
    tabs.forEach(([id]) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);
  return (
    <nav aria-label="On this page" className="sticky top-[68px] z-30 border-b border-line bg-white">
      <div className="wrap flex overflow-x-auto">
        {tabs.map(([id, l]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined} className={cn('shrink-0 border-b-[3px] px-3.5 py-3.5 text-[14.5px] transition-colors hover:text-navy', active === id ? 'border-orange font-semibold text-navy' : 'border-transparent text-soft')}>{l}</a>
        ))}
      </div>
    </nav>
  );
}

function Detail({ service, d }: { service: Service; d: ServiceDetail }) {
  usePageTitle(d.title);
  const [path, navigate] = useLocation();
  const requested = new URLSearchParams(useSearch()).get('state');
  const state = STATES.find((s) => s === requested);
  const [pkg, setPkg] = useState<string>();
  const isTrade = service.code === 'TL';
  const pick = (name: string) => { setPkg(name); scrollToId('proposal'); };
  const place = state ?? 'the state you are in';

  return <DesignSections sections={[
    section('state-filter', 'State filter', {}, (c) => (<>
      {(isTrade || state) && (
        <div className="border-b border-line bg-mist">
          <div className="wrap flex flex-wrap items-center gap-2 py-3.5">
            <span className="mr-2 text-[14px] font-semibold">Filter by state</span>
            {['All states', ...STATES].map((s) => {
              const on = s === (state ?? 'All states');
              return <button key={s} type="button" aria-pressed={on} data-testid={`button-state-${s}`} onClick={() => navigate(s === 'All states' ? path : `${path}?state=${s}`, { replace: true })} className={cn('min-h-[42px] rounded-full border px-4 text-[14px] font-semibold transition-colors', on ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:border-navy')}>{s}</button>;
            })}
          </div>
        </div>
      )}
    </>)),
    section('hero', 'Hero & intro', { group: d.group, title: d.title, lead: d.lead, stats: d.stats }, (c) => (<>
      <section className="on-dark relative overflow-hidden bg-navy text-white">
        <Squares className="-bottom-[190px] -right-[60px] opacity-40" size={180} />
        <div className="wrap relative grid gap-10 py-10 lg:grid-cols-[1fr_456px] lg:gap-14 lg:pb-16">
          <div>
            <Crumbs dark items={[{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: d.group, href: '/services' }, { label: d.crumb }]} />
            <p className="mb-4 inline-block rounded-full bg-steel px-3.5 py-1.5 text-[13px] font-semibold text-[#fbdcb4]">{c.group}{state && ` · ${state}`}</p>
            <h1 className="h1 !text-[clamp(2.1rem,1.5rem+2.1vw,3.1rem)]">{c.title}</h1>
            <p className="mt-5 max-w-[620px] text-[17px] leading-[1.7] text-[#d5dee7]">{c.lead}</p>
            <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-5">
              {c.stats.map((s) => <div key={s.label} className="flex flex-col-reverse border-l-[3px] border-orange pl-3.5"><dt className="text-[13.5px] text-ice">{s.label}</dt><dd className="font-display text-[22px] font-bold leading-snug">{s.value}</dd></div>)}
            </dl>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#packages" data-testid="link-see-packages" className="btn btn-orange">See packages</a>
              <Link href={`/contact?topic=${encodeURIComponent(service.name)}`} className="btn btn-line">Talk to a specialist</Link>
            </div>
          </div>
          <ProposalForm service={service.name} serviceOptions={serviceNames} state={state} pkg={pkg} />
        </div>
      </section>
    </>)),
    section('state-note', 'State note', {}, (c) => (<>
      <StateNote service={service.name} state={state ?? null} />
    </>)),
    section('tabs', 'Page tabs', {}, (c) => (<>
      <SectionTabs />

    </>)),
    section('overview', 'Overview & who needs it', { heading: `${d.crumb}: how we help`, overview: d.overview, laws: d.laws, whoHeading: "Who it's for", who: d.who }, (c) => (<>
      <section id="overview" className="wrap py-14 md:py-[72px]">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="eyebrow mb-2">Overview</p>
            <h2 className="h2">{c.heading}</h2>
            <p className="mt-4 text-[17px] leading-[1.75] text-body">{c.overview}</p>
            <h3 className="mb-3 mt-6 !font-sans text-[14px] font-bold">Laws and rules covered</h3>
            <ul className="flex flex-wrap gap-2">{c.laws.map((l) => <li key={l} className="rounded-full border border-line px-4 py-2 text-[13.5px]">{l}</li>)}</ul>
          </div>
          <div>
            <h2 className="mb-4 text-[20px] font-bold">{c.whoHeading}</h2>
            <ul className="space-y-3">{c.who.map((w, i) => <li key={w}><Reveal delay={i * 0.05} className="flex gap-3 rounded-xl bg-mist px-5 py-4 text-[16px] font-medium"><span aria-hidden="true" className="text-rust">✓</span>{w}</Reveal></li>)}</ul>
          </div>
        </div>
        {isTrade && (
          <div className="tile mt-12 p-6 md:p-7" aria-live="polite">
            <h2 className="text-[20px] font-bold">Trade licence at a glance{state && ` · ${state}`}</h2>
            <dl className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[['Where you apply', state ? `The municipal body for your address in ${state}` : 'Your local municipal body'], ['Areas covered', state ? `Every city you operate in, ${state}` : 'Every city you operate in'], ['Shops Act alongside', `The Act of ${place}`], ['Fee and validity', 'Set by each local body']].map(([k, v]) => <div key={k}><dt className="text-[13.5px] text-soft">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}
            </dl>
          </div>
        )}
      </section>

    </>)),
    section('included', "What's included", { heading: 'Everything handled, end to end', items: d.included }, (c) => (<>
      <section id="included" className="wrap pb-16 md:pb-[84px]">
        <p className="eyebrow mb-2">What's included</p>
        <h2 className="h2 mb-7">{c.heading}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {c.items.map((x, i) => (
            <Reveal key={x.title} delay={(i % 4) * 0.06} className="tile h-full p-6"><span className="num">0{i + 1}</span><h3 className="h3 mt-4">{x.title}</h3><p className="mt-2 text-[15px] leading-relaxed text-body">{x.text}</p></Reveal>
          ))}
        </div>
      </section>

    </>)),
    section('how', 'How it works', { heading: 'From first call to fully compliant', steps: d.steps }, (c) => (<>
      <section id="how" className="wrap pb-16 md:pb-[84px]">
        <p className="eyebrow mb-2">How it works</p>
        <h2 className="h2 mb-7">{c.heading}</h2>
        <Timeline steps={c.steps} />
      </section>

    </>)),
    section('documents', 'Documents & deliverables', { heading: 'Share these to get started', documents: d.docs, note: d.note, deliverables: d.deliverables }, (c) => (<>
      <section id="documents" className="wrap grid gap-5 pb-16 md:pb-[84px] lg:grid-cols-2">
        <Reveal className="rounded-[20px] bg-mist p-7 md:p-8">
          <p className="eyebrow mb-1.5">Documents we need</p>
          <h2 className="text-[25px] font-bold">{c.heading}</h2>
          <ul className="mt-4 text-[16px] text-body">{c.documents.map((x) => <li key={x} className="flex gap-3 border-b border-[#dfe5ec] py-3"><span aria-hidden="true">—</span>{x}</li>)}</ul>
          <p className="mt-5 text-[13.5px] text-soft">{c.note}</p>
        </Reveal>
        <Reveal delay={0.08} className="on-dark rounded-[20px] bg-navy p-7 text-white md:p-8">
          <p className="eyebrow mb-1.5">What you get</p>
          <h2 className="text-[25px] font-bold">Deliverables</h2>
          <ul className="mt-4 text-[16px]">{c.deliverables.map((x) => <li key={x} className="flex gap-3 border-b border-white/10 py-3"><span aria-hidden="true" className="text-orange">✓</span>{x}</li>)}</ul>
        </Reveal>
      </section>

    </>)),
    section('numbers', 'Key numbers', { numbers: [['4,000+', 'Employers served'], ['10+ yrs', 'Labour law practice'], ['28 states', 'Compliance coverage'], ['1 day', 'Reply time']] }, (c) => (<>
      <section aria-label="In numbers" className="wrap pb-16 md:pb-[84px]"><StatsStrip items={c.numbers} /></section>

    </>)),
    section('packages', 'Indicative pricing', { heading: 'Indicative packages', packages: d.packages }, (c) => (<>
      <section id="packages" className="wrap pb-16 md:pb-[84px]">
        <div className="mb-7 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow mb-2">Packages</p><h2 className="h2">{c.heading}</h2></div>
          <p className="text-[14.5px] text-soft">GST extra. Request a package, or book a consultation first.</p>
        </div>
        <Packages items={c.packages} onPick={pick} buy={d.crumb} />
      </section>

    </>)),
    section('faqs', 'FAQs', { heading: 'Common questions', questions: d.faqs }, (c) => (<>
      <section id="faqs" className="wrap grid gap-12 pb-16 md:pb-[84px] lg:grid-cols-[1.8fr_1fr]">
        <div><p className="eyebrow mb-2">FAQs</p><h2 className="h2 mb-3">{c.heading}</h2><FaqList items={c.questions} /></div>
        <aside>
          <h2 className="mb-4 text-[20px] font-bold">Related services</h2>
          <div className="space-y-3">
            {d.related.map((code) => {
              const s = serviceByCode(code);
              return s && <Link key={code} href={serviceHref(s)} data-testid={`link-related-${s.slug}`} className="tile lift flex items-center gap-3.5 p-4"><span className="num shrink-0">{code}</span><span className="flex-1"><span className="block font-semibold">{s.name}</span><span className="block text-[13.5px] text-soft">{s.desc}</span></span><span aria-hidden="true" className="text-rust">→</span></Link>;
            })}
          </div>
          <Link href="/services" className="ulink mt-5 inline-block">View all services →</Link>
        </aside>
      </section>
    </>)),
    section('cta', 'Call to action', { heading: d.help, text: 'Book a free 30-minute call with a specialist – scheduled in your time zone.' }, (c) => (<>
      <div className="pb-20 md:pb-24"><CtaBand title={c.heading} text={c.text} /></div>
    </>)),
  ]} />;
}

export default function ServicePage() {
  const { slug } = useParams<{ slug: string }>();
  const service = allServices.find((s) => s.slug === slug);
  if (service?.code === 'EO') return <Redirect to="/employer-of-record" replace />;
  if (service?.code === 'LC') return <LabourCodeService />;
  if (!service) return <NotFound />;
  return <Detail key={service.code} service={service} d={serviceDetails[service.code]} />;
}
