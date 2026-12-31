import { DesignSections, section } from '@/lib/design-content';
import { CountUp, Reveal, usePageTitle } from '@/components/blocks';
import { User } from 'lucide-react';

const values = [
  ['Accuracy first', 'Every filing checked twice. Proof shared every time.'], ['Plain language', 'Law explained so HR, finance and HQ can act on it.'],
  ['Responsive', 'One business day to reply, faster at month-end.'], ['Ownership', 'One manager who owns your account end to end.'],
];
const team = [['IP', 'Indra Pant', 'Founder & Principal Advisor'], ['', 'Compliance', 'Head – Compliance'], ['', 'Payroll & EOR', 'Head – Payroll & EOR'], ['', 'Client relationships', 'Client Relationship Lead']];

export default function About() {
  usePageTitle('About us');
  return <DesignSections sections={[
    section('story', 'Introduction', { eyebrow: "About us", heading: "A labour law practice built for the Labour Code era", intro: "Labour Code Advisor grew out of more than a decade of hands-on PF, ESI, Shops Act, CLRA and payroll work for Indian employers. Today we help mid-size companies and foreign subsidiaries move to the new Codes and stay compliant in every state.", numbers: [['10+', 'Years in practice'], ['4,000+', 'Employers served'], ['4', 'Offices'], ['28', 'States covered']] }, (c) => (<>
      <section id="story" className="wrap grid items-end gap-10 py-14 md:py-20 lg:grid-cols-[1.7fr_1fr] lg:gap-24">
        <div>
          <p className="eyebrow mb-3">{c.eyebrow}</p>
          <h1 className="h1">{c.heading}</h1>
          <p className="mt-5 max-w-[720px] text-[18px] leading-[1.65] text-body">{c.intro}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3.5">{c.numbers.map(([v, l]) => <div key={l} className="flex flex-col-reverse rounded-2xl bg-mist p-5"><dt className="text-[13.5px] text-body">{l}</dt><dd className="font-display text-[29px] font-bold leading-tight"><CountUp value={v} /></dd></div>)}</dl>
      </section>
    </>)),
    section('values', 'How we are different', { cards: values }, (c) => (<>
      <section id="why" aria-label="How we are different" className="wrap grid gap-6 pb-16 sm:grid-cols-2 md:pb-20 lg:grid-cols-4">
        {c.cards.map(([t, d], i) => <Reveal key={t} delay={i * 0.07} className="border-t-[3px] border-navy pt-5"><h2 className="h3">{t}</h2><p className="mt-1.5 text-[16px] leading-relaxed text-body">{d}</p></Reveal>)}
      </section>
    </>)),
    section('team', 'Leadership & team', { heading: "Leadership & team", members: team }, (c) => (<>
      <section id="team" className="wrap pb-16 md:pb-20">
        <h2 className="h2 mb-6">{c.heading}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {c.members.map(([initials, name, role], i) => (
            <Reveal key={role} delay={i * 0.07}>
              <div aria-hidden="true" className="grid aspect-[4/5] place-items-center rounded-2xl bg-tile font-display text-[56px] font-bold text-[#8d9caf]">{initials || <User size={52} strokeWidth={1.4} />}</div>
              <h3 className="h3 mt-4">{initials ? name : role}</h3>
              <p className="mt-1 text-[14.5px] text-soft">{initials ? role : name}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>)),
    section('partners', 'Partner network', { heading: "Partner network", text: "We work alongside CA firms, company secretaries and law firms so your India entity gets joined-up advice on tax, corporate and labour matters.", partners: ['Chartered accountants', 'Company secretaries', 'Law firms', 'Payroll software partners', 'ZefoHR'] }, (c) => (<>
      <section id="partners" className="wrap pb-20 md:pb-24">
        <div className="grid items-center gap-8 rounded-3xl bg-mist p-6 md:p-12 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div><h2 className="h2">{c.heading}</h2><p className="mt-3 text-[16.5px] leading-relaxed text-body">{c.text}</p></div>
          <ul className="flex flex-wrap gap-3">{c.partners.map((p) => <li key={p} className="rounded-xl border border-line bg-white px-5 py-3 text-[15.5px] font-medium">{p}</li>)}</ul>
        </div>
      </section>
    </>)),
  ]} />;
}
