import { Link } from 'wouter';
import { usePageTitle } from '@/components/blocks';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <section className="wrap flex min-h-[62dvh] flex-col items-start justify-center py-20">
      <p aria-hidden="true" className="font-display text-[clamp(96px,18vw,190px)] font-bold leading-[.85] text-orange">404</p>
      <h1 className="h2 mt-7">We can't find that page</h1>
      <p className="mt-3 max-w-[520px] text-[17px] leading-relaxed text-body">The link may be old or mistyped. All 21 services are listed in one place.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/services" className="btn btn-navy">View all services</Link><Link href="/" className="btn btn-soft">Back to home</Link></div>
    </section>
  );
}
