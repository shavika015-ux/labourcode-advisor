import { DesignSections, section } from '@/lib/design-content';
import { Link, useSearch } from 'wouter';
import { StateNote } from '@/components/state-note';
import { Reveal, usePageTitle } from '@/components/blocks';
import { EnquiryForm, emailField, nameField, type FormField } from '@/components/enquiry-form';
import { COUNTRIES } from '@/data/site';

const quoteFields: FormField[] = [
  { ...nameField, half: true }, { ...emailField, half: true },
  { name: 'company', label: 'Company', placeholder: 'Company name', half: true },
  { name: 'country', label: 'HQ country', kind: 'select', options: [...COUNTRIES, 'Other'], half: true },
  { name: 'headcount', label: 'Employees to hire', kind: 'select', options: ['1 – 5', '6 – 20', '21 – 50', 'More than 50'], half: true },
  { name: 'location', label: 'City in India', placeholder: 'e.g. Bengaluru', half: true },
  { name: 'message', label: 'Roles & expected CTC', placeholder: 'e.g. 2 sales managers, ₹18–24 L' },
];
const offer = [
  ['Employment contracts', 'India-compliant offer letters and agreements, IP and confidentiality clauses.'],
  ['Monthly payroll', 'Salary, TDS, payslips and bank transfers on time.'],
  ['PF / ESI / PT / LWF', 'Registrations, deductions, challans and returns.'],
  ['Benefits', 'Group health insurance, gratuity and leave as per law.'],
  ['Onboarding & exits', 'Background checks, induction, notice, F&F settlement.'],
  ['Entity transfer', 'Move staff to your own subsidiary when you are ready.'],
];
const compare = [
  ['Time to hire', '7–10 days', '3–6 months to incorporate'], ['Upfront cost', 'None', 'Incorporation, office, registrations'],
  ['Payroll & filings', 'Handled by us', 'Your team or a vendor'], ['Labour Code compliance', 'Included', 'Your responsibility'],
  ['Best for', '1–50 employees, market entry', 'Larger, long-term operations'], ['Exit', 'Simple, per employee', 'Winding-up process'],
];
const steps = [
  ['Share role & offer', 'Role, CTC, start date and city.', 'Day 1'], ['Cost proposal', 'All-in monthly cost and service agreement.', 'Day 1–2'],
  ['Contract signed', 'Employee signs our India contract.', 'Day 3–5'], ['Onboarding', 'UAN, ESIC, bank and benefits set up.', 'Day 5–10'],
  ['First payroll', 'Payslips, filings and your monthly invoice.', 'Month-end'],
];

export default function EmployerOfRecord() {
  const state = new URLSearchParams(useSearch()).get('state');
  usePageTitle('Employer of Record in India');
  return <DesignSections sections={[
    section('hero', 'Introduction', { eyebrow: "Employer of Record · India", heading: "Hire your team in India. No entity required.", text: "We become the legal employer of your India staff and handle contracts, payroll, PF, ESI, PT, LWF, benefits, onboarding and exits under Indian law. You manage the work; we carry the compliance.", button: "Get an EOR quote", numbers: [['7–10 days', 'Typical time to onboard'], ['0', 'Entities you need to set up'], ['100%', 'Statutory filings handled'], ['1', 'Monthly invoice in USD/EUR/JPY']] }, (c) => (<>
      <section className="bg-cream">
        <div className="wrap grid items-center gap-10 py-12 md:py-[72px] lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div>
            <p className="eyebrow mb-3">{c.eyebrow}</p>
            <h1 className="h1">{c.heading}</h1>
            <p className="mt-5 max-w-[620px] text-[18px] leading-[1.7] text-body">{c.text}</p>
            <div className="mt-7 flex flex-wrap items-center gap-6"><a href="#quote" data-testid="link-eor-quote" className="btn btn-navy">{c.button}</a><Link href="/contact?topic=Employer%20of%20Record" className="font-semibold underline underline-offset-4">Talk to a specialist →</Link></div>
          </div>
          <dl className="grid grid-cols-2 gap-3.5">
            {c.numbers.map(([v, l], i) => <Reveal key={l} delay={i * 0.06} className="flex min-h-[116px] flex-col-reverse justify-end rounded-2xl bg-white p-5 md:p-6"><dt className="mt-1 text-[14px] text-body">{l}</dt><dd className="font-display text-[25px] font-bold leading-tight md:text-[31px]">{v}</dd></Reveal>)}
          </dl>
        </div>
      </section>
    </>)),
    section('state', 'State note', {}, (c) => (<>
      <StateNote service="Employer of Record" state={state} />
    </>)),
    section('offer', "Who it's for", { eyebrow: "Who it's for", heading: "Foreign companies testing or growing in India", text: "Ideal for 1–50 employees, a first sales or engineering hire, or a bridge while your subsidiary is being incorporated.", cards: offer }, (c) => (<>
      <section className="wrap grid gap-9 py-14 md:py-[80px] lg:grid-cols-[1fr_1.7fr] lg:gap-14">
        <div><p className="eyebrow mb-2">{c.eyebrow}</p><h2 className="text-[29px] font-bold leading-[1.2] md:text-[34px]">{c.heading}</h2><p className="mt-4 text-[16.5px] leading-relaxed text-body">{c.text}</p></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{c.cards.map(([t, d], i) => <Reveal key={t} delay={(i % 3) * 0.06} className="tile h-full p-5"><h3 className="text-[17.5px] font-bold">{t}</h3><p className="mt-1.5 text-[14.5px] leading-relaxed text-body">{d}</p></Reveal>)}</div>
      </section>
    </>)),
    section('compare', 'Comparison table', { heading: "EOR vs setting up your own entity", rows: compare }, (c) => (<>
      <section className="wrap pb-16 md:pb-[84px]">
        <h2 className="h2 mb-6">{c.heading}</h2>
        <div className="tile overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table">
          <table className="w-full min-w-[640px] text-left text-[15.5px]">
            <thead className="bg-mist font-display text-[15px]"><tr><td className="w-[28%] px-5 py-4" /><th scope="col" className="w-[34%] px-5 py-4">Labour Code Advisor EOR</th><th scope="col" className="px-5 py-4">Own Indian subsidiary</th></tr></thead>
            <tbody>{c.rows.map(([a, b, c]) => <tr key={a} className="border-t border-line"><th scope="row" className="px-5 py-4 font-semibold">{a}</th><td className="px-5 py-4">{b}</td><td className="px-5 py-4 text-body">{c}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>)),
    section('steps', 'Offer to first payroll', { heading: "From offer to first payroll", steps }, (c) => (<>
      <section className="wrap pb-16 md:pb-[84px]">
        <h2 className="h2 mb-6">{c.heading}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{c.steps.map(([t, d, w], i) => <li key={t}><Reveal delay={i * 0.06} className="h-full rounded-2xl bg-mist p-5"><span className="grid size-9 place-items-center rounded-full bg-navy font-display text-sm font-bold text-white">{i + 1}</span><h3 className="mt-3 text-[17.5px] font-bold">{t}</h3><p className="mt-1.5 text-[14.5px] leading-relaxed text-body">{d}</p><p className="mt-2 text-[13px] font-bold text-rust">{w}</p></Reveal></li>)}</ol>
      </section>
    </>)),
    section('quote', 'Quote form', { heading: "Get your EOR quote", text: "Tell us about the roles. We send an all-in monthly cost per employee – salary, employer statutory contributions and our fee – within one business day.", fee: "Indicative EOR fee: on request" }, (c) => (<>
      <section id="quote" className="wrap pb-20 md:pb-24">
        <div className="grid gap-9 rounded-3xl bg-navy p-6 text-white md:p-12 lg:grid-cols-[1fr_1.55fr] lg:gap-14">
          <div><h2 className="h2">{c.heading}</h2><p className="mt-4 text-[17px] leading-relaxed text-ice">{c.text}</p><p className="mt-4 text-[15px] text-white">{c.fee}</p></div>
          <div className="rounded-[20px] bg-white p-6 text-navy md:p-7"><EnquiryForm type="eor_quote" testId="eor" fields={quoteFields} defaults={{ country: 'Japan', headcount: '1 – 5' }} submitLabel="Request EOR quote" extra={{ service: 'Employer of Record' }} consent="I agree to be contacted about this quote (DPDP Act, 2023)." success="Your all-in monthly cost will follow within one business day." /></div>
        </div>
      </section>
    </>)),
  ]} />;
}
