import { DesignSections, section } from '@/lib/design-content';
import { Link } from 'wouter';
import { Reveal, usePageTitle } from '@/components/blocks';
import { EnquiryForm, emailField, nameField, type FormField } from '@/components/enquiry-form';
import { cn } from '@/lib/utils';
import { COUNTRIES } from '@/data/site';

const fields: FormField[] = [
  { ...nameField, label: 'Name', half: true }, { ...emailField, half: true },
  { name: 'country', label: 'Parent company country', kind: 'select', options: [...COUNTRIES, 'Other'], half: true },
  { name: 'headcount', label: 'Employees in India', kind: 'select', options: ['Under 100', '100 – 500', '500 – 1,000', 'More than 1,000'], half: true },
];
const offer = [
  ['India HR & labour law setup', 'Applicable laws by state, policies, standing orders and employment contracts.'],
  ['Registrations', 'EPF, ESIC, Shops & Establishment, PT, LWF and CLRA – all states.'],
  ['Payroll', 'Monthly payroll, TDS, payslips and HQ-ready cost reports.'],
  ['Compliance calendar', 'Every due date tracked as a task with proof of filing.'],
  ['Labour Code readiness', 'Gap review and implementation for the four new Codes.'],
  ['Dedicated relationship manager', 'One English-speaking contact who knows your entity.'],
];
const calendar = [
  ['15 Jan', 'PF ECR & ESI challan – Dec', 'Filed', 'bg-[#dff3e6] text-[#17653a]'],
  ['15 Jan', 'LWF half-yearly – Maharashtra', 'Filed', 'bg-[#dff3e6] text-[#17653a]'],
  ['20 Jan', 'Professional tax – Karnataka', 'In progress', 'bg-cream text-rust'],
  ['31 Jan', 'Shops Act renewal – Pune', 'Docs needed', 'bg-[#fde3e0] text-[#a3271d]'],
  ['31 Jan', 'Quarterly HQ compliance report', 'Scheduled', 'bg-tile text-navy'],
];

export default function ForeignSubsidiaries() {
  usePageTitle('India HR and labour law for foreign subsidiaries');
  return <DesignSections sections={[
    section('hero', 'Introduction', { eyebrow: "For foreign subsidiaries", heading: "Your India HR and labour law partner, reporting to HQ in plain English", text: "For Japanese, European and US companies with an Indian entity: setup, registrations, payroll, a managed compliance calendar and Labour Code readiness – with one relationship manager.", countries: COUNTRIES }, (c) => (<>
      <section className="on-dark bg-navy text-white">
        <div className="wrap py-14 md:py-20">
          <p className="eyebrow mb-3">{c.eyebrow}</p>
          <h1 className="h1 max-w-[840px]">{c.heading}</h1>
          <p className="mt-6 max-w-[720px] text-[18px] leading-[1.7] text-[#d5dee7]">{c.text}</p>
          <ul className="mt-7 flex flex-wrap gap-2.5">{c.countries.map((c) => <li key={c} className="rounded-full border border-white/20 px-4 py-2 text-[14px] font-medium">{c}</li>)}</ul>
        </div>
      </section>
    </>)),
    section('offer', 'What we do', { cards: offer }, (c) => (<>
      <section className="wrap grid gap-4 py-14 sm:grid-cols-2 md:py-20 lg:grid-cols-4">
        {c.cards.map(([t, d], i) => <Reveal key={t} delay={(i % 4) * 0.06} className="tile h-full p-7"><p className="font-display font-bold text-rust">0{i + 1}</p><h2 className="h3 mt-3">{t}</h2><p className="mt-2 text-[15px] leading-relaxed text-body">{d}</p></Reveal>)}
      </section>
    </>)),
    section('calendar', 'Compliance calendar', { heading: "A compliance calendar your HQ can read", text: "Every statutory due date becomes a tracked task. Each month you receive a one-page status report: filed, pending, and any notices – with proof of filing in the client portal.", reportTitle: "Example status report · January 2027", rows: calendar.map((r) => r.slice(0, 3)) }, (c) => (<>
      <section className="wrap grid items-center gap-10 pb-16 md:pb-[84px] lg:grid-cols-[1fr_1.12fr] lg:gap-12">
        <div>
          <h2 className="h2">{c.heading}</h2>
          <p className="mt-4 text-[17px] leading-[1.7] text-body">{c.text}</p>
          <Link href="/sign-in?role=client" className="ulink mt-4 inline-block">See the client portal →</Link>
        </div>
        <Reveal className="rounded-[20px] bg-mist p-5 md:p-6">
          <p className="mb-4 font-display text-[17px] font-bold">{c.reportTitle}</p>
          <ul className="space-y-2.5">{c.rows.map(([d, t, s], i) => <li key={t} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl bg-white px-4 py-3.5 text-[14.5px]"><b className="w-12 shrink-0">{d}</b><span className="min-w-[150px] flex-1 text-body">{t}</span><span className={cn('rounded-full px-3 py-1 text-[12.5px] font-semibold', calendar[i % calendar.length][3])}>{s}</span></li>)}</ul>
        </Reveal>
      </section>
    </>)),
    section('contact', 'Speak to a specialist', { heading: "Speak to a specialist", text: "Calls in English, scheduled in your time zone. Japanese-language pages available on request." }, (c) => (<>
      <section className="wrap pb-20 md:pb-24">
        <div className="grid gap-9 rounded-3xl bg-cream p-6 md:p-12 lg:grid-cols-[1fr_1.45fr] lg:gap-14">
          <div><h2 className="h2">{c.heading}</h2><p className="mt-4 text-[16.5px] leading-relaxed text-body">{c.text}</p></div>
          <EnquiryForm type="contact" testId="subsidiary" fields={fields} defaults={{ country: 'Japan', headcount: 'Under 100' }} context="Enquiry from the foreign subsidiaries page" submitLabel="Send enquiry" button="navy" />
        </div>
      </section>
    </>)),
  ]} />;
}
