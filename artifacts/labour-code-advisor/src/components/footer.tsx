import { LockKeyhole, Phone } from 'lucide-react';
import { SiWhatsapp } from 'react-icons/si';
import { Link } from 'wouter';
import { MenuLink } from '@/components/menu-link';
import { childrenOf, useSiteMenu } from '@/lib/menu';
import { Logo } from '@/components/header';
import { NewsletterForm } from '@/components/enquiry-form';
import { OFFICES } from '@/data/site';
import { useSiteSettings } from '@/lib/site-settings';

export function Footer() {
  const menu = useSiteMenu('footer');
  const { phone, phoneHref } = useSiteSettings();
  return (
    <footer className="bg-deep pb-24 text-ice md:pb-0">
      <div className="wrap pt-14 md:pt-[72px]">
        <div className="grid gap-10 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="sm:col-span-3 lg:col-span-1 lg:pr-16">
            <Logo light />
            <p className="mb-5 mt-6 max-w-[400px] text-[14.5px] leading-relaxed">Labour law compliance, New Labour Code implementation, payroll and Employer of Record services for mid-size companies and foreign subsidiaries in India.</p>
            <div className="max-w-[400px]"><NewsletterForm dark testId="footer-newsletter" /></div>
          </div>
          {childrenOf(menu, null).map((column) => (
            <div key={column.id}>
              <h2 className="mb-3 !font-sans text-[14.5px] font-bold text-white">{column.label}</h2>
              <ul>{childrenOf(menu, column.id).map((item) => <li key={item.id}><MenuLink item={item} className={`inline-block py-1 text-[14.5px] hover:text-white hover:underline ${item.label.includes('→') ? 'font-semibold text-white' : ''}`} /></li>)}</ul>
            </div>
          ))}
          <div>
            <h2 className="mb-3 !font-sans text-[14.5px] font-bold text-white">Offices</h2>
            <ul className="text-[14.5px]">
              {OFFICES.map((o) => <li key={o}><Link href="/contact#offices" className="inline-block py-1 hover:text-white hover:underline">{o}</Link></li>)}
              <li><a href={phoneHref} className="inline-block py-1 hover:text-white hover:underline">{phone}</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 py-7 text-[13.5px] lg:flex-row lg:items-center lg:justify-between">
          <p>© 2026 Labour Code Advisor. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 lg:mr-16">
            <p>Privacy Policy · Terms of Use · Cookie Policy · Disclaimer</p>
          <Link href="/sign-in?role=admin" data-testid="link-admin-login" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 hover:border-white/50 hover:text-white"><LockKeyhole size={13} className="text-orange" />Owner / Super Admin login</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function ContactDock() {
  const { phone, phoneHref, whatsappHref } = useSiteSettings();
  return (
    <>
      <div className="fixed bottom-6 right-6 z-40 hidden flex-col gap-3 md:flex">
        <a href={whatsappHref} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" data-testid="link-whatsapp" className="lift grid size-14 place-items-center rounded-full bg-leaf text-white shadow-lg"><SiWhatsapp size={24} /></a>
        <a href={phoneHref} aria-label={`Call ${phone}`} data-testid="link-call" className="lift grid size-14 place-items-center rounded-full border border-white/20 bg-navy text-white shadow-lg"><Phone size={21} /></a>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2.5 border-t border-line bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <a href={whatsappHref} target="_blank" rel="noreferrer" data-testid="link-whatsapp-mobile" className="btn btn-sm bg-[#187a42] text-white">WhatsApp</a>
        <a href={phoneHref} data-testid="link-call-mobile" className="btn btn-navy btn-sm">Call us</a>
      </div>
    </>
  );
}
