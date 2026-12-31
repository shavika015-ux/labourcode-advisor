import { DesignSections, section } from '@/lib/design-content';
import { Crumbs, usePageTitle } from '@/components/blocks';
import { EnquiryForm, emailField, nameField, phoneField, type FormField } from '@/components/enquiry-form';
import { EMAIL, OFFICES } from '@/data/site';

const areas = [
  ['Compliance', 'Monthly filings, registers, registrations and inspections.'],
  ['Payroll & EOR', 'Payroll processing, employee onboarding and exits.'],
  ['Client relationships', 'Owning client accounts and keeping work on track.'],
];
const fields: FormField[] = [
  { ...nameField, half: true }, { ...emailField, label: 'Email', half: true }, phoneField,
  { name: 'service', label: 'Area of interest', kind: 'select', options: [...areas.map(([a]) => a), 'Other'] },
  { name: 'location', label: 'Preferred office', kind: 'select', options: OFFICES },
  { name: 'message', label: 'About you', placeholder: 'Experience, qualifications and a link to your profile or CV', kind: 'textarea', required: true },
];

export default function Careers() {
  usePageTitle('Careers');
  return <DesignSections sections={[
    section('hero', 'Introduction', { heading: "Careers", intro: `Work with employers on labour law, payroll and compliance from our offices in ${OFFICES.join(', ')}. Tell us about yourself and we will contact you when a suitable role is open.` }, (c) => (<>
      <section className="bg-mist">
        <div className="wrap py-12 md:py-[64px]">
          <Crumbs items={[{ label: 'Home', href: '/' }, { label: 'About', href: '/about' }, { label: 'Careers' }]} />
          <h1 className="h1">{c.heading}</h1>
          <p className="mt-4 max-w-[720px] text-[18px] leading-relaxed text-body">{c.intro}</p>
        </div>
      </section>
    </>)),
    section('apply', 'Roles & application form', { areas, formHeading: 'Introduce yourself' }, (c) => (<>
      <div className="wrap space-y-10 py-12 md:py-[64px]">
        <div className="grid gap-4 md:grid-cols-3">{c.areas.map(([t, d]) => <div key={t} className="tile p-6"><h2 className="h3">{t}</h2><p className="mt-2 text-[15px] leading-relaxed text-body">{d}</p></div>)}</div>
        <section className="grid gap-8 rounded-3xl bg-mist p-6 md:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div><h2 className="h2">{c.formHeading}</h2><p className="mt-3 text-body">You can also email <a className="ulink" href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p></div>
          <div className="rounded-[20px] bg-white p-6"><EnquiryForm type="contact" testId="careers" fields={fields} defaults={{ service: areas[0][0], location: OFFICES[0] }} context="Career enquiry" submitLabel="Send application" consent="I consent to my data being used for recruitment (DPDP Act, 2023)." success="We will contact you if a suitable role is open." /></div>
        </section>
      </div>
    </>)),
  ]} />;
}
