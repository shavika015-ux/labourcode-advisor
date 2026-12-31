import { DesignSections, section } from '@/lib/design-content';
import { Link } from 'wouter';
import { Crumbs, Reveal, usePageTitle } from '@/components/blocks';
import { serviceGroups, serviceHref } from '@/data/site';

const groupId = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');

export default function Services() {
  usePageTitle('All services');
  return <DesignSections sections={[
    section('hero', 'Introduction', { heading: "All services", intro: "21 services across labour law compliance, registrations and payroll – for mid-size companies and foreign subsidiaries in India." }, (c) => (<>
      <section className="bg-navy pb-14 pt-10 text-white">
        <div className="wrap">
          <Crumbs dark items={[{ label: 'Home', href: '/' }, { label: 'Services' }]} />
          <h1 className="h1">{c.heading}</h1>
          <p className="mt-4 max-w-[660px] text-[17px] leading-relaxed text-ice">{c.intro}</p>
        </div>
      </section>
    </>)),
    section('list', 'Service cards', { helpText: "Not sure which service fits? We'll map your obligations on a free call.", helpButton: 'Talk to a specialist', background: 'default' }, (c) => (<>
      <div className="wrap space-y-14 py-14 md:space-y-16 md:py-[72px]">
        {serviceGroups.map((g) => (
          <section key={g.name} id={groupId(g.name)}>
            <h2 className="mb-5 flex flex-wrap items-baseline gap-x-3 text-[26px] font-bold md:text-[30px]">{g.name}<span className="font-sans text-sm font-normal tracking-normal text-soft">{g.services.length} services</span></h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {g.services.map((s, i) => (
                <Reveal key={s.code} delay={(i % 4) * 0.05}>
                  <Link href={serviceHref(s)} data-testid={`link-service-${s.slug}`} className="tile lift flex h-full min-h-[206px] flex-col p-6">
                    <span className="num">{s.code}</span>
                    <h3 className="mt-4 text-[18.5px] font-bold leading-snug">{s.name}</h3>
                    <span className="mt-1.5 text-[14px] leading-relaxed text-soft">{s.desc}</span>
                    <span className="mt-auto pt-4 text-[14.5px] font-semibold">View service →</span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        ))}
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-cream p-7 md:flex-row md:items-center md:justify-between md:px-8">
          <p className="font-display text-[19px] font-bold">{c.helpText}</p>
          <Link href="/contact" className="btn btn-navy btn-sm shrink-0">{c.helpButton}</Link>
        </div>
      </div>
    </>)),
  ]} />;
}
