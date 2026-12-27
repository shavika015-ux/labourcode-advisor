import { Link, useParams } from 'wouter';
import { Crumbs, usePageTitle } from '@/components/blocks';
import { Calculator, hasCalculator } from '@/components/calculators';
import { EnquiryForm, emailField, nameField, phoneField, type FormField } from '@/components/enquiry-form';
import { allTools, toolHref, toolPages } from '@/data/tool-pages';
import NotFound from '@/pages/not-found';

const fields: FormField[] = [
  { ...nameField, half: true }, { ...emailField, half: true }, phoneField,
  { name: 'message', label: 'What do you need?', placeholder: 'States, number of employees, your question', kind: 'textarea', required: true },
];

function Tool({ slug }: { slug: string }) {
  const tool = allTools.find((t) => t.slug === slug)!;
  const page = toolPages[slug];
  usePageTitle(tool.name);
  return (
    <>
      <section className="bg-mist">
        <div className="wrap py-12 md:py-[64px]">
          <Crumbs items={[{ label: 'Home', href: '/' }, { label: 'Resources', href: '/resources' }, { label: tool.name }]} />
          <p className="eyebrow mb-2">{tool.group.name}</p>
          <h1 className="h1">{tool.name}</h1>
          <p className="mt-4 max-w-[720px] text-[18px] leading-relaxed text-body">{page.intro}</p>
        </div>
      </section>
      <div className="wrap space-y-10 py-12 md:py-[64px]">
        {hasCalculator(slug) && <Calculator slug={slug} />}
        <div className="grid gap-4 md:grid-cols-3">
          {page.points.map(([title, text]) => <div key={title} className="tile p-6"><h2 className="h3">{title}</h2><p className="mt-2 text-[15px] leading-relaxed text-body">{text}</p></div>)}
        </div>
        {page.table && (
          <section>
            <h2 className="mb-4 text-[24px] font-bold">{page.table.caption}</h2>
            <div className="tile overflow-x-auto" tabIndex={0} role="region" aria-label={page.table.caption}>
              <table className="w-full min-w-[320px] text-left text-[15.5px]">
                <thead className="bg-mist font-display"><tr>{page.table.headers.map((h) => <th key={h} scope="col" className="px-5 py-3">{h}</th>)}</tr></thead>
                <tbody>{page.table.rows.map((row) => <tr key={row.join()} className="border-t border-line">{row.map((cell, i) => <td key={i} className="px-5 py-3">{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>
            {page.table.note && <p className="mt-3 text-[13.5px] text-soft">{page.table.note}</p>}
          </section>
        )}
        {page.links && (
          <ul className="flex flex-wrap gap-3">
            {page.links.map(([label, href]) => <li key={href}>{href.startsWith('/') ? <Link href={href} className="btn btn-soft btn-sm">{label} →</Link> : <a href={href} target="_blank" rel="noreferrer" className="btn btn-soft btn-sm">{label} ↗</a>}</li>)}
          </ul>
        )}
        <section className="grid gap-8 rounded-3xl bg-mist p-6 md:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div><h2 className="h2">Ask a specialist</h2><p className="mt-3 text-body">Send your question about {tool.name}. We reply within one business day.</p></div>
          <div className="rounded-[20px] bg-white p-6"><EnquiryForm key={slug} type="contact" testId="tool" fields={fields} extra={{ service: tool.name }} submitLabel="Send request" consent="I consent to my data being used to answer this request (DPDP Act, 2023)." /></div>
        </section>
        <nav aria-label={`More in ${tool.group.name}`}>
          <h2 className="mb-4 text-[20px] font-bold">More in {tool.group.name}</h2>
          <ul className="flex flex-wrap gap-2">{tool.group.tools.filter(([name]) => name !== tool.name).map(([name]) => <li key={name}><Link href={toolHref(name)} className="block rounded-full border border-line px-4 py-2 text-[14px] font-semibold hover:border-navy">{name}</Link></li>)}</ul>
        </nav>
      </div>
    </>
  );
}

export default function ToolRoute() {
  const { slug = '' } = useParams<{ slug: string }>();
  return toolPages[slug] ? <Tool key={slug} slug={slug} /> : <NotFound />;
}
