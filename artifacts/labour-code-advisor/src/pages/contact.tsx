import { DesignSections, section } from '@/lib/design-content';
import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { useSearch } from 'wouter';
import { Reveal, usePageTitle } from '@/components/blocks';
import { Booking } from '@/components/booking';
import { EnquiryForm, emailField, nameField, phoneField, type FormField } from '@/components/enquiry-form';
import { allServices, EMAIL, OFFICES } from '@/data/site';
import { useSiteSettings } from '@/lib/site-settings';

const names = allServices.map((s) => s.name);

export default function Contact() {
  const { phone, phoneHref } = useSiteSettings();
  usePageTitle('Contact & book a consultation');
  const topic = new URLSearchParams(useSearch()).get('topic')?.slice(0, 120) || undefined;
  const isService = !!topic && names.includes(topic);
  const fields = useMemo<FormField[]>(() => [
    nameField, emailField, phoneField,
    { name: 'service', label: 'Interested in', kind: 'select', options: topic && !isService ? [topic, ...names] : names },
    { name: 'message', label: 'Message', placeholder: 'How can we help?', kind: 'textarea', required: true },
  ], [topic, isService]);
  return <DesignSections sections={[
    section('hero', 'Introduction', { heading: "Contact & book a consultation", intro: "Pick a 30-minute slot in your own time zone, or send us a message. We reply within one business day." }, (c) => (<>
      <section className="bg-mist">
        <div className="wrap py-14 md:py-[72px]">
          <h1 className="h1">{c.heading}</h1>
          <p className="mt-4 max-w-[640px] text-[18px] leading-relaxed text-body">{c.intro}</p>
          {topic && <p data-testid="text-topic" className="mt-5 inline-block rounded-full bg-cream px-4 py-2 text-[14.5px] font-semibold">About: {topic}</p>}
        </div>
      </section>
    </>)),
    section('booking', 'Booking & message form', { formHeading: "Send a message" }, (c) => (<>
      <div className="wrap grid items-start gap-6 py-10 md:py-14 lg:grid-cols-[1.42fr_1fr] lg:gap-8">
        <Booking key={`b-${topic}`} topic={topic} />
        <section id="message" className="rounded-[20px] bg-navy p-6 text-white md:p-7">
          <h2 className="mb-5 text-[22px] font-bold">{c.formHeading}</h2>
          <EnquiryForm key={`m-${topic}`} dark type="contact" testId="contact" fields={fields} defaults={{ service: topic ?? names[0] }} submitLabel="Send message" consent="I consent to my data being used to answer this message (DPDP Act, 2023)." />
        </section>
      </div>
    </>)),
    section('offices', 'Offices', { heading: "Our offices", offices: OFFICES }, (c) => (<>
      <section id="offices" className="wrap pb-20 md:pb-24">
        <h2 className="h2 mb-5">{c.heading}</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {c.offices.map((o, i) => (
            <Reveal key={o} delay={i * 0.06} className="tile overflow-hidden">
              <div aria-hidden="true" className="grid h-[136px] place-items-center bg-tile text-rust"><MapPin size={30} strokeWidth={1.6} /></div>
              <div className="p-5"><h3 className="h3">{o}</h3><a href={phoneHref} className="mt-2 block text-[15px] text-body hover:underline">{phone}</a><a href={`mailto:${EMAIL}`} className="mt-1 block break-words text-[15px] text-body hover:underline">{EMAIL}</a></div>
            </Reveal>
          ))}
        </div>
      </section>
    </>)),
  ]} />;
}
