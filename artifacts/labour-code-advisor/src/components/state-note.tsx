import { Link } from 'wouter';
import { STATES } from '@/data/site';

const laws: Record<string, { shops: string; pt: string | null; lwf: string }> = {
  Maharashtra: { shops: 'Maharashtra Shops and Establishments (Regulation of Employment and Conditions of Service) Act, 2017', pt: 'Maharashtra State Tax on Professions, Trades, Callings and Employments Act, 1975', lwf: 'Maharashtra Labour Welfare Fund Act, 1953' },
  Karnataka: { shops: 'Karnataka Shops and Commercial Establishments Act, 1961', pt: 'Karnataka Tax on Professions, Trades, Callings and Employments Act, 1976', lwf: 'Karnataka Labour Welfare Fund Act, 1965' },
  Gujarat: { shops: 'Gujarat Shops and Establishments (Regulation of Employment and Conditions of Service) Act, 2019', pt: 'Gujarat State Tax on Professions, Trades, Callings and Employments Act, 1976', lwf: 'Gujarat Labour Welfare Fund Act, 1953' },
  Haryana: { shops: 'Punjab Shops and Commercial Establishments Act, 1958, as applied in Haryana', pt: null, lwf: 'Punjab Labour Welfare Fund Act, 1965, as applied in Haryana' },
  Delhi: { shops: 'Delhi Shops and Establishments Act, 1954', pt: null, lwf: 'Bombay Labour Welfare Fund Act, 1953, as extended to Delhi' },
};

/** State content for the ?state= links under each service in the menu. */
export function StateNote({ service, state }: { service: string; state: string | null }) {
  const name = STATES.find((s) => s === state);
  if (!name) return null;
  const law = laws[name];
  return (
    <section aria-label={`${service} in ${name}`} data-testid="state-note" className="wrap py-10">
      <div className="rounded-3xl bg-cream p-6 md:p-10">
        <p className="eyebrow mb-2">{name}</p>
        <h2 className="h2">{service} in {name}</h2>
        <p className="mt-3 max-w-[760px] text-body">For establishments in {name}, we check the central law together with the state rules that apply to your locations, confirm the registrations and due dates, and list what you need to do.</p>
        <dl className="mt-6 grid gap-4 md:grid-cols-3">
          {[['Shops and establishments', law.shops], ['Professional Tax', law.pt ?? `${name} does not levy Professional Tax.`], ['Labour Welfare Fund', law.lwf]].map(([k, v]) => <div key={k} className="rounded-2xl bg-white p-5"><dt className="text-[13.5px] text-soft">{k}</dt><dd className="mt-1 font-semibold leading-snug">{v}</dd></div>)}
        </dl>
        <Link href={`/contact?topic=${encodeURIComponent(`${service} – ${name}`)}`} className="btn btn-navy btn-sm mt-6">Ask about {name}</Link>
      </div>
    </section>
  );
}
