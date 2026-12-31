import { Link } from 'wouter';
import { Reveal, usePageTitle } from '@/components/blocks';
import { toolGroups } from '@/data/site';
import { toolHref } from '@/data/tool-pages';
import { LibraryCollection } from '@/components/library-resources';

export default function Resources() {
  usePageTitle('Free HR tools & labour law library');
  return (
    <>
      <section className="bg-mist">
        <div className="wrap flex flex-col gap-6 py-14 md:flex-row md:items-end md:justify-between md:py-[72px]">
          <div><h1 className="h1 max-w-[640px]">Free HR tools & labour law library</h1><p className="mt-4 max-w-[700px] text-[18px] leading-relaxed text-body">Calculators, state-wise minimum wages and statutory references from our partner portal ZefoHR. Choose a tool below, or ask a specialist.</p></div>
          <span className="tile shrink-0 self-start px-5 py-3 text-[14.5px] font-semibold md:self-auto">Powered by ZefoHR</span>
        </div>
      </section>
      <div className="wrap space-y-12 py-14 md:space-y-14 md:py-[72px]">
        {toolGroups.map((g) => (
          <section key={g.id} id={g.id}>
            <h2 className="mb-5 text-[25px] font-bold md:text-[28px]">{g.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {g.tools.map(([t, d], i) => (
                <Reveal key={t} delay={(i % 4) * 0.05}>
                  <Link href={toolHref(t)} data-testid={`link-tool-${g.id}-${i}`} className="tile lift group block h-full p-5">
                    <span className="flex justify-between gap-3"><h3 className="text-[17px] font-bold">{t}</h3><span aria-hidden="true" className="text-rust transition-transform group-hover:translate-x-1">→</span></span>
                    <span className="mt-1.5 block text-[14px] leading-relaxed text-soft">{d}</span>
                  </Link>
                </Reveal>
              ))}
            </div>
            {g.id === 'minimum-wages' && <LibraryCollection collection="minimum-wage" />}
            {g.id === 'e-library' && <LibraryCollection collection="e-library" />}
          </section>
        ))}
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-cream p-7 md:flex-row md:items-center md:justify-between">
          <p className="max-w-[640px] text-[17px] font-medium leading-relaxed">Need these numbers applied to your workforce? Our specialists can run the calculations for your whole payroll.</p>
          <Link href="/contact?topic=Payroll%20outsourcing" className="btn btn-navy btn-sm shrink-0">Talk to us</Link>
        </div>
      </div>
    </>
  );
}
