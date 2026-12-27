import { useState, type FormEvent } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { MailPreview, Stepper, orderApi, rupees, type PreviewMail } from '@/components/order';
import { usePageTitle, PACKAGE_PRICES } from '@/components/blocks';
import { serviceDetails } from '@/data/service-details';
import { messageOf } from '@/lib/auth';
import { cn } from '@/lib/utils';

const services = Object.values(serviceDetails).filter((s) => s.packages.length === PACKAGE_PRICES.length);
const input = 'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[14px] font-normal text-navy';
const label = 'block text-[12px] font-bold text-navy';
const EMPTY = { company: '', gstin: '', name: '', designation: '', email: '', phone: '' };
const FIELDS: [keyof typeof EMPTY, string, string, string][] = [
  ['company', 'Company name', 'text', 'Your registered company name'], ['gstin', 'GSTIN (optional)', 'text', '15 characters'],
  ['name', 'Your full name', 'text', 'Full name'], ['designation', 'Designation', 'text', 'e.g. HR Director'],
  ['email', 'Work email', 'email', 'name@company.com'], ['phone', 'Phone', 'tel', '+91 00000 00000'],
];

export default function BuyPage() {
  usePageTitle('Buy a package');
  const query = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const [step, setStep] = useState<'choose' | 'details' | 'pay' | 'done'>('choose');
  const [service, setService] = useState(Math.max(0, services.findIndex((s) => s.crumb === (query.get('service') ?? 'Payroll outsourcing'))));
  const [tier, setTier] = useState(Number(query.get('tier') ?? 1) % 3 || 0);
  const [details, setDetails] = useState(EMPTY);
  const [method, setMethod] = useState<'online' | 'bank'>('online');
  const [agreed, setAgreed] = useState(false);
  const [done, setDone] = useState<{ orderNo: string; preview?: PreviewMail } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentId, setPaymentId] = useState('');

  const chosen = services[service];
  const pack = chosen.packages[tier];
  const price = Number(PACKAGE_PRICES[tier].replace(/\D/g, ''));
  const gst = Math.round(price * 0.18);
  const go = (next: typeof step) => { setStep(next); setError(''); window.scrollTo({ top: 0 }); };

  async function pay(event: FormEvent) {
    event.preventDefault();
    // Razorpay is mocked until API keys are available, so an online payment always succeeds.
    const mockId = method === 'online' ? `pay_mock_${Date.now().toString(36)}` : undefined;
    setBusy(true);
    setError('');
    try {
      const order = await orderApi<{ orderNo: string; preview?: PreviewMail }>('', { ...details, service: chosen.crumb, packageName: pack.name, forWho: pack.forWho, tier, method, accept: agreed, paymentId: mockId });
      // With no email account connected, take the buyer straight to the agreement.
      if (mockId && order.preview?.link) {
        navigate(`${order.preview.link}?paid=${mockId}`);
        window.scrollTo({ top: 0 });
        return;
      }
      setDone(order);
      setPaymentId(mockId ?? '');
      go('done');
    } catch (caught) {
      setError(messageOf(caught));
    }
    setBusy(false);
  }

  const alert = error && <p role="alert" className="mt-4 rounded-lg bg-[#fbe7e7] px-3 py-2.5 text-[12.5px] font-semibold text-[#a11d1d]">{error}</p>;
  const back = (to: typeof step) => <button type="button" className="btn btn-sm border border-line bg-white" onClick={() => go(to)}>Back</button>;

  return (
    <section className="bg-mist">
      <div className="wrap py-10">
        <Stepper current={step === 'choose' ? 0 : step === 'done' ? 2 : 1} />
        {step === 'done' && done ? (
          <div className="mx-auto max-w-[640px] rounded-2xl border border-line bg-white p-8">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#e6f2e9] text-xl font-bold text-[#267044]">✓</span>
            <h1 className="mt-4 font-display text-[26px] font-bold text-navy">{method === 'online' ? 'Test payment received. Check your email.' : 'Proforma invoice on its way.'}</h1>
            <p className="mt-2 text-[14px] text-body">{method === 'online' ? <>We sent your client agreement to <b>{details.email}</b>. Open the link in that email to approve it.</> : <>We sent a proforma invoice to <b>{details.email}</b>. The agreement link follows once your transfer arrives.</>}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-[13px]">
              <div><dt className="text-soft">Order</dt><dd className="font-bold text-navy" data-testid="text-order-number">{done.orderNo}</dd></div>
              <div><dt className="text-soft">Package</dt><dd className="font-bold text-navy">{chosen.crumb} – {pack.name}</dd></div>
              {paymentId && <div className="col-span-2"><dt className="text-soft">Payment reference (mock)</dt><dd className="break-all font-bold text-navy">{paymentId}</dd></div>}
            </dl>
            <p className="mt-5 rounded-xl bg-cream p-3 text-[12.5px] text-navy">Your client login stays locked until the agreement is approved or a signed copy is uploaded.</p>
            {done.preview && <MailPreview mail={done.preview} label={method === 'online' ? 'See the agreement email' : 'See the invoice email'} />}
            <button type="button" className="btn btn-sm mt-5 border border-line bg-white" onClick={() => { setDone(null); setAgreed(false); go('choose'); }}>Buy another package</button>
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              {step === 'choose' && (
                <>
                  <h1 className="font-display text-[30px] font-bold text-navy">Choose your package</h1>
                  <label className={cn(label, 'mt-4 max-w-[420px]')}>Service
                    <select className={input} value={service} onChange={(e) => setService(Number(e.target.value))} data-testid="select-buy-service">{services.map((s, i) => <option key={s.crumb} value={i}>{s.crumb}</option>)}</select>
                  </label>
                  <div className="mt-5 grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Package">
                    {chosen.packages.map((p, i) => (
                      <button key={p.name} type="button" role="radio" aria-checked={tier === i} onClick={() => setTier(i)} className={cn('flex flex-col items-start rounded-2xl border-2 p-5 text-left', tier === i ? 'border-orange bg-cream' : 'border-line bg-white')} data-testid={`button-buy-tier-${i}`}>
                        <span className="flex w-full justify-between font-bold text-navy">{p.name}<span aria-hidden="true">{tier === i ? '●' : '○'}</span></span>
                        <span className="mt-1 text-[12.5px] text-soft">{p.forWho}</span>
                        <span className="mt-3 font-display text-[26px] font-bold text-navy">{PACKAGE_PRICES[i]}</span>
                        <span className="mt-3 space-y-1.5 text-[13px] text-body">{p.items.map((item) => <span key={item} className="block">✓ {item}</span>)}</span>
                      </button>
                    ))}
                  </div>
                  <button type="button" className="btn btn-orange btn-sm mt-6" onClick={() => go('details')} data-testid="button-buy-details">Continue to your details</button>
                </>
              )}
              {step === 'details' && (
                <form onSubmit={(e) => { e.preventDefault(); go('pay'); }}>
                  <h1 className="font-display text-[30px] font-bold text-navy">Your details</h1>
                  <div className="mt-4 rounded-2xl border border-line bg-white p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {FIELDS.map(([key, name, type, hint]) => (
                        <label key={key} className={label}>{name}
                          <input className={input} type={type} placeholder={hint} required={key !== 'gstin'} value={details[key]} maxLength={key === 'gstin' ? 15 : 160} minLength={key === 'phone' ? 8 : undefined} pattern={key === 'gstin' ? '[0-9A-Za-z]{15}' : undefined} onChange={(e) => setDetails({ ...details, [key]: e.target.value })} data-testid={`input-buy-${key}`} />
                        </label>
                      ))}
                    </div>
                    <p className="mt-4 text-[12.5px] text-soft">We send the agreement and your login link to this work email, so please check it carefully.</p>
                  </div>
                  <div className="mt-5 flex gap-3">{back('choose')}<button type="submit" className="btn btn-orange btn-sm" data-testid="button-buy-payment">Continue to payment</button></div>
                </form>
              )}
              {step === 'pay' && (
                <form onSubmit={pay}>
                  <h1 className="font-display text-[30px] font-bold text-navy">Payment</h1>
                  <div className="mt-4 space-y-3">
                    {([['online', 'Pay online', 'UPI, card or net banking through Razorpay. Test mode for now: no money is taken.'], ['bank', 'Bank transfer', 'We email a proforma invoice. The agreement link follows once your transfer arrives.']] as const).map(([value, name, note]) => (
                      <label key={value} className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-5', method === value ? 'border-orange bg-cream' : 'border-line bg-white')}>
                        <input type="radio" name="method" className="mt-1" checked={method === value} onChange={() => setMethod(value)} data-testid={`radio-pay-${value}`} />
                        <span><b className="block text-navy">{name}</b><span className="text-[13px] text-body">{note}</span></span>
                      </label>
                    ))}
                  </div>
                  <label className="mt-4 flex items-start gap-2 text-[13px] text-body"><input type="checkbox" className="mt-1" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} data-testid="checkbox-buy-terms" />I accept the Terms of Use, Privacy Policy and refund policy.</label>
                  {alert}
                  <div className="mt-5 flex gap-3">{back('details')}<button type="submit" className="btn btn-orange btn-sm" disabled={busy} data-testid="button-buy-pay">{busy ? (method === 'online' ? 'Processing payment…' : 'Please wait…') : method === 'online' ? `Pay ${rupees(price + gst)}` : 'Email me the invoice'}</button></div>
                </form>
              )}
            </div>
            <aside className="rounded-2xl bg-navy p-6 text-white">
              <h2 className="text-[17px] font-bold text-white">Your order</h2>
              <p className="mt-3 font-bold">{chosen.crumb}</p>
              <p className="text-[12.5px] text-ice">{pack.name} · {pack.forWho}</p>
              <dl className="mt-4 space-y-2 border-t border-white/15 pt-4 text-[13px]">
                <div className="flex justify-between"><dt className="text-ice">Package</dt><dd>{rupees(price)}</dd></div>
                <div className="flex justify-between"><dt className="text-ice">GST (18%)</dt><dd>{rupees(gst)}</dd></div>
                <div className="flex justify-between text-[16px] font-bold"><dt>Total</dt><dd data-testid="text-order-total">{rupees(price + gst)}</dd></div>
              </dl>
              <p className="mt-5 text-[12.5px] font-bold text-orange">After you pay</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[12.5px] text-ice">
                <li>We email you the client agreement.</li><li>You approve it online, or sign and upload it.</li><li>You get a link to set your password.</li>
              </ol>
              <p className="mt-4 text-[12px] text-ice">Already a client? <Link href="/sign-in?role=client" className="underline">Log in</Link></p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
