import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'wouter';
import { CountUp, CtaBand, FaqList, Reveal, Squares, StatsStrip, usePageTitle } from '@/components/blocks';
import { QuestionDialog } from '@/components/dialogs';
import { cn } from '@/lib/utils';
import { homeFaqs, READINESS } from '@/data/site';

interface Slide {
  tab: string; pill: string; title: string; accent: string; lead: string; more?: string;
  primary: [string, string]; secondary: [string, string]; panel: ReactNode;
}

const readiness = [
  ['50% wage rule – salary restructure', 'Done', 'bg-leaf'],
  ['Fixed-term & gig worker policies', 'Done', 'bg-leaf'],
  ['Single registration & returns (OSH)', 'In progress', 'bg-orange'],
  ['Gratuity provisioning update', 'Due 15 Jan', 'bg-[#b42318]'],
];

const slides: Slide[] = [
  {
    tab: 'Compliance, handled', pill: 'Labour law compliance · PAN-India', title: 'India labour law,', accent: 'handled end to end.',
    lead: 'Compliance, Labour Code implementation, payroll and EOR for mid-size companies and foreign subsidiaries.',
    primary: ['Book a free consultation', '/contact'], secondary: ['Explore services', '/services'],
    more: 'One advisor, one portal, no surprises at inspection time.',
    panel: (
      <div className="rounded-[20px] bg-white p-6 text-navy">
        <div className="flex items-baseline justify-between gap-3"><p className="font-display text-xl font-bold">Labour Code readiness</p><p className="text-[13px] text-soft">Acme India Pvt Ltd</p></div>
        <p className="mt-3 flex items-baseline gap-3"><span className="font-display text-[56px] font-bold leading-none">82%</span><span className="text-[14px] font-semibold text-leaf">+24 pts this quarter</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist"><span className="block h-full w-[82%] bg-orange" /></div>
        <ul className="mt-4 space-y-2.5">
          {readiness.map(([task, status, dot]) => (
            <li key={task} className="flex items-center gap-3 rounded-xl bg-mist px-4 py-3 text-[14.5px]">
              <i aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', dot)} />
              <span className="flex-1">{task}</span><span className="shrink-0 text-[12.5px] text-soft">{status}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    tab: 'Employer of Record', pill: 'Employer of Record', title: 'Hire in India.', accent: 'No entity needed.',
    lead: 'We employ your India team on your behalf – contracts, payroll, PF, ESI, benefits and exits – so you can start in days, not months.',
    primary: ['Get an EOR quote', '/employer-of-record#quote'], secondary: ['How EOR works', '/employer-of-record'],
    panel: (
      <div>
        <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-navy">
          {['Tokyo', 'Munich', 'Austin'].map((city) => <span key={city} className="rounded-full bg-white px-3.5 py-1.5">{city}</span>)}
          <span aria-hidden="true" className="text-ice">→</span><span className="rounded-full bg-orange px-3.5 py-1.5">Your team in India</span>
        </p>
        <div className="mt-4 rounded-[20px] bg-white p-6 text-navy">
          <p className="font-display text-xl font-bold">Monthly cost · 1 engineer, Bengaluru</p>
          <ul className="mt-3 text-[15px]">
            {['Gross salary', 'Employer PF & statutory', 'Health insurance', 'EOR service fee'].map((item) => (
              <li key={item} className="flex justify-between gap-4 border-b border-line py-3"><span>{item}</span><b>On quote</b></li>
            ))}
            <li className="flex justify-between gap-4 pt-3.5 font-bold"><span>All-in, one invoice</span><span className="font-display text-lg">In your quote</span></li>
          </ul>
        </div>
        <p className="mt-3 inline-block rounded-full bg-leaf px-3.5 py-1.5 text-[13px] font-semibold text-white">Onboarded in 7–10 days · no entity</p>
      </div>
    ),
  },
  {
    tab: 'New Labour Codes', pill: 'New Labour Codes are in force', title: 'Four Codes.', accent: 'Is your payroll ready?',
    lead: 'The 50% wage rule changes PF, gratuity and take-home pay. We assess, restructure and implement with your HR and finance teams.',
    primary: ['Free readiness check', READINESS], secondary: ['Read the Codes guide', '/new-labour-codes'],
    panel: (
      <div>
        <p className="flex items-end gap-5 font-display font-bold leading-[.78]" aria-label="29 to 4">
          <span className="text-[124px] text-[#42597a]">29</span><span aria-hidden="true" className="pb-2 font-sans text-[56px] font-normal text-orange">→</span><span className="text-[168px]">4</span>
        </p>
        <p className="mb-4 mt-9 text-[15px] text-white">central labour laws consolidated into four Codes</p>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            ['Code on Wages', 'Wages & bonus', 'bg-white text-navy'], ['Social Security', 'PF, ESI, gratuity', 'bg-orange text-navy'],
            ['Industrial Relations', 'Standing orders', 'bg-steel text-white'], ['OSH Code', 'Registration, safety', 'bg-white text-navy'],
          ].map(([t, d, c]) => <div key={t} className={cn('rounded-[14px] px-4 py-4', c)}><p className="font-display text-[16.5px] font-bold">{t}</p><p className="mt-0.5 text-[13px] opacity-80">{d}</p></div>)}
        </div>
      </div>
    ),
  },
];

function Hero() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const running = auto && !reduced;
  const slide = slides[index];
  const pick = (i: number) => { setAuto(false); setIndex((i + slides.length) % slides.length); };
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  const bar = (i: number) => i === index && (
    <span key={`${i}-${running}`} onAnimationEnd={() => setIndex((i + 1) % slides.length)} className={cn('hero-bar absolute inset-0 block rounded-full bg-orange', !running && 'held')} />
  );
  return (
    <section
      aria-roledescription="carousel" aria-label="What we do"
      className={cn('on-dark relative overflow-hidden bg-navy text-white', paused && 'hero-paused')}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    >
      <Squares className="-right-[150px] -top-[70px] md:hidden" size={136} />
      <Squares className="-top-[59px] left-[calc(50%+211px)] hidden opacity-95 md:grid" size={300} />
      <div className="wrap relative pb-20 pt-10 md:pb-24 md:pt-14">
        <div className="grid min-h-[410px] items-center md:min-h-[540px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={index} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`}
              initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.38, ease: [0.2, 0.7, 0.3, 1] }}
              className="grid items-center gap-12 lg:grid-cols-[1fr_480px] lg:gap-20 lg:pr-11"
            >
              <div className="max-w-[600px]">
                <p className="mb-5 inline-block rounded-full bg-steel px-3.5 py-1.5 text-[13.5px] font-semibold text-[#fbdcb4]">{slide.pill}</p>
                <h1 className="h1">{slide.title} <span className="text-orange">{slide.accent}</span></h1>
                <p className="mt-5 max-w-[560px] text-[17px] leading-[1.6] text-[#d5dee7] md:text-[19px]">{slide.lead}{slide.more && <span className="hidden md:inline"> {slide.more}</span>}</p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link href={slide.primary[1]} data-testid="link-hero-primary" className="btn btn-orange">{slide.primary[0]}</Link>
                  <Link href={slide.secondary[1]} data-testid="link-hero-secondary" className="btn btn-line">{slide.secondary[0]}</Link>
                </div>
              </div>
              <div className="hidden lg:block">{slide.panel}</div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-7 flex justify-center md:hidden">
          {slides.map((s, i) => (
            <button key={s.tab} type="button" aria-label={`Show ${s.tab}`} aria-current={i === index} onClick={() => pick(i)} className="grid h-11 place-items-center px-1.5">
              <span className={cn('relative block h-1.5 overflow-hidden rounded-full bg-[#4a617d] transition-all', i === index ? 'w-8' : 'w-1.5')}>{bar(i)}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 hidden items-center gap-4 md:flex">
          {slides.map((s, i) => (
            <button key={s.tab} type="button" data-testid={`button-slide-${i}`} aria-current={i === index} onClick={() => pick(i)} className="flex-1 text-left">
              <span className="relative mb-4 block h-[3px] overflow-hidden rounded-full bg-[#334b67]">{bar(i)}</span>
              <span className={cn('block text-[12.5px] font-semibold', i === index ? 'text-orange' : 'text-ice')}>0{i + 1}</span>
              <span className={cn('block text-[14.5px] font-semibold', i === index ? 'text-white' : 'text-ice')}>{s.tab}</span>
            </button>
          ))}
          <button type="button" aria-label="Previous slide" data-testid="button-hero-prev" onClick={() => pick(index - 1)} className="ml-1 grid size-12 place-items-center rounded-full border border-white/25 text-lg hover:border-white">←</button>
          <button type="button" aria-label="Next slide" data-testid="button-hero-next" onClick={() => pick(index + 1)} className="grid size-12 place-items-center rounded-full bg-white text-lg text-navy hover:bg-cream">→</button>
        </div>
      </div>
    </section>
  );
}

const stats = [['4,000+', 'Employers served'], ['10+ yrs', 'Labour law practice'], ['28 states', 'Compliance coverage'], ['4.5 ★', 'Google rating']];

const quick = [
  ['✓', 'Free readiness check', 'Labour Code review in 30 minutes', READINESS],
  ['24h', 'EOR quote in 24 hours', 'All-in monthly cost per hire', '/employer-of-record#quote'],
  ['₹', 'Free HR calculators', 'Gratuity, CTC, PF & ESI and more', '/resources'],
];

const bento = [
  ['02', 'Compliance management', 'PF, ESI, PT, LWF and returns on a monthly calendar.', '/services/compliance-management', 'cream'],
  ['03', 'Payroll outsourcing', 'Accurate, on-time payroll with statutory deductions.', '/services/payroll-outsourcing', ''],
  ['04', 'Employer of Record', 'Employ talent in India without an entity.', '/employer-of-record', ''],
  ['05', 'Labour law audit', 'Gap audits before inspections, funding or M&A.', '/services/labour-law-audit', ''],
  ['06', 'Registrations & licences', 'EPF, ESIC, Shops Act, CLRA – all states.', '/services#registrations-licences', ''],
  ['07', 'PoSH & HR policies', 'Code-compliant policies, IC setup and training.', '/services/posh-compliance', 'cream'],
];

const mobileServices = [
  ['Labour Code implementation', 'Salary restructuring & policies', '/services/labour-code-implementation'],
  ['Compliance management', 'PF, ESI, PT, LWF, Shops Act', '/services/compliance-management'],
  ['Payroll outsourcing', 'On-time, statutory-correct payroll', '/services/payroll-outsourcing'],
  ['Employer of Record', 'Hire without an entity', '/employer-of-record'],
  ['Labour law audit', 'Gap audits & due diligence', '/services/labour-law-audit'],
  ['PoSH compliance', 'Policy, IC, training', '/services/posh-compliance'],
];

const audiences = [
  ['Foreign subsidiaries', 'Japanese, European and US companies with an Indian entity', 'Plain-English reporting to HQ and a dedicated relationship manager.', 'Explore →', '/foreign-subsidiaries', 'on-dark bg-navy text-white'],
  ['Mid-size companies', '100 to 5,000 employees across states', 'Compliance management, Labour Code implementation and payroll.', 'Explore →', '/services', 'bg-mist'],
  ['Employer of Record', 'Hire in India before you have an entity', 'Contracts, payroll, PF/ESI/PT/LWF, benefits, onboarding and exits.', 'Get an EOR quote →', '/employer-of-record#quote', 'bg-cream'],
];

const process = [
  ['Discovery call', 'We map your entity, states, headcount and current gaps.'],
  ['Proposal & onboarding', 'Clear scope and fees; documents collected in the portal.'],
  ['Fix & implement', 'Registrations, restructuring and policies brought up to date.'],
  ['Stay compliant', 'Monthly calendar, proof of filing and HQ-ready reports.'],
];

const stories = [
  ['FS', 'Foreign subsidiaries', 'Japanese, European and US companies with an Indian entity'],
  ['MS', 'Mid-size companies', '100 to 5,000 employees across states'],
  ['EO', 'Employer of Record', 'Companies hiring in India before they have an entity'],
];

const mobileFaqs = [
  { q: 'Do the New Labour Codes apply to us?', a: 'The four Codes are in force. How each provision applies depends on your establishment and state rules, which we confirm in the readiness check.' },
  { q: 'Can you work with our HQ abroad?', a: 'Yes. We report in English, schedule calls in your time zone and share monthly compliance summaries with HQ.' },
  { q: 'EOR or our own subsidiary?', a: 'EOR lets you hire in days without an entity; setting up your own usually takes 3–6 months. You can move staff to your subsidiary later.' },
  { q: 'Which states do you cover?', a: 'All Indian states and union territories, with offices in Delhi, Noida, Gurugram and Bhopal.' },
];

function LogoRow({ from, reverse }: { from: number; reverse?: boolean }) {
  const logos = Array.from({ length: 7 }, (_, i) => from + i);
  return (
    <div className={cn('marquee', reverse && 'reverse')}>
      {[0, 1, 2, 3].map((copy) => (
        <ul key={copy} aria-hidden={copy > 0} className="flex">
          {logos.map((n) => (
            <li key={n} className="mr-4 w-[168px] shrink-0 rounded-[14px] border border-line bg-white p-3.5 md:w-[200px]">
              <span className="grid h-[62px] place-items-center rounded-md bg-mist text-[13px] text-soft">Client logo {n}</span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function Stories() {
  const [i, setI] = useState(0);
  const step = (n: number) => setI((v) => (v + n + stories.length) % stories.length);
  const [code, who, detail] = stories[i];
  return (
    <section className="hidden bg-mist md:block md:py-20" aria-roledescription="carousel" aria-label="Client stories">
      <div className="wrap grid gap-8 lg:grid-cols-[1fr_1.9fr] lg:gap-12">
        <div>
          <p className="eyebrow mb-2">Client stories</p>
          <h2 className="h2">What clients say</h2>
          <div className="mt-5 flex gap-2.5">
            <button type="button" aria-label="Previous story" data-testid="button-story-prev" onClick={() => step(-1)} className="grid size-12 place-items-center rounded-full border border-line bg-white hover:border-navy">←</button>
            <button type="button" aria-label="Next story" data-testid="button-story-next" onClick={() => step(1)} className="grid size-12 place-items-center rounded-full bg-navy text-white hover:bg-steel">→</button>
          </div>
          <p className="mt-4 text-sm text-soft">{i + 1} / {stories.length} · ★ 4.5 average on Google</p>
        </div>
        <div className="relative grid min-h-[230px] content-center overflow-hidden rounded-[20px] bg-white p-7 md:p-11" aria-live="polite">
          <span aria-hidden="true" className="absolute right-7 top-4 font-display text-[110px] font-bold leading-none text-cream">”</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} className="relative" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.28 }}>
              <p className="font-display text-[22px] font-medium leading-snug md:text-[27px]">Client stories appear here once the client has approved them. Talk to us about our work in this area.</p>
              <div className="mt-6 flex items-center gap-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-navy font-display text-sm font-bold text-white">{code}</span>
                <p><span className="block font-semibold">{who}</span><span className="block text-sm text-soft">{detail}</span></p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Faqs() {
  const [cat, setCat] = useState(0);
  const [ask, setAsk] = useState(false);
  const group = homeFaqs[cat];
  return (
    <section id="faqs" className="wrap hidden gap-10 py-24 md:grid lg:grid-cols-[1fr_1.75fr] lg:gap-12">
      <div>
        <h2 className="h2">Questions, answered</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-body">Can't find what you need? Our specialists reply within one business day.</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {homeFaqs.map((g, i) => (
            <button key={g.name} type="button" aria-pressed={i === cat} data-testid={`button-faq-category-${i}`} onClick={() => setCat(i)} className={cn('flex min-h-[46px] items-center justify-between rounded-[10px] border px-4 text-left text-[15px] font-semibold transition-colors', i === cat ? 'border-navy bg-navy text-white' : 'border-line hover:border-navy')}>
              {g.name}<span className={cn('grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs', i === cat ? 'bg-orange text-navy' : 'bg-mist')}>{g.items.length}</span>
            </button>
          ))}
        </div>
        <button type="button" data-testid="button-ask-question" onClick={() => setAsk(true)} className="ulink mt-5">Ask us a question →</button>
      </div>
      <div>
        <div className="flex items-baseline justify-between border-b-2 border-navy pb-3">
          <h3 className="text-[23px] font-bold">{group.name}</h3><span className="text-[13.5px] text-soft">{group.items.length} questions</span>
        </div>
        <motion.div key={cat} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}><FaqList items={group.items} /></motion.div>
      </div>
      <QuestionDialog open={ask} onOpenChange={setAsk} />
    </section>
  );
}

export default function Home() {
  usePageTitle('Labour Code Advisor | Labour law compliance, payroll and EOR in India');
  return (
    <>
      <Hero />
      <div className="wrap relative z-10 -mt-12 md:-mt-[72px]">
        <dl className="grid grid-cols-2 gap-6 rounded-[20px] bg-steel p-6 text-white md:hidden">
          {stats.map(([v, l]) => <div key={l} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-[13.5px] text-ice">{l.replace('Compliance coverage', 'Coverage')}</dt><dd className="font-display text-[27px] font-bold leading-tight"><CountUp value={v} /></dd></div>)}
        </dl>
        <div className="hidden gap-4 md:grid md:grid-cols-3">
          {quick.map(([icon, t, d, h], i) => (
            <Link key={t} href={h} data-testid={`link-quick-${i}`} className={cn('lift group flex items-center gap-3.5 rounded-[20px] p-5 shadow-[0_18px_40px_-18px_rgba(15,42,69,.35)] xl:gap-4 xl:p-6', i === 0 ? 'bg-orange' : 'bg-white')}>
              <span className={cn('grid size-[52px] shrink-0 place-items-center rounded-xl font-display text-[16px] font-bold', i === 0 ? 'bg-navy text-orange' : 'bg-cream text-rust')}>{icon}</span>
              <span className="min-w-0 flex-1"><span className="block font-display text-[18px] font-bold leading-snug">{t}</span><span className={cn('block text-[13.5px]', i === 0 ? 'text-navy' : 'text-soft')}>{d}</span></span>
              <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">→</span>
            </Link>
          ))}
        </div>
      </div>
      <section aria-label="In numbers" className="wrap hidden py-16 md:block"><StatsStrip items={stats} /></section>

      <section id="clients" className="overflow-hidden bg-mist py-12 md:py-[72px]">
        <div className="wrap mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow mb-2">Our clients</p><h2 className="h2 max-w-[600px]">Trusted by 4,000+ employers across India and abroad</h2></div>
          <p className="shrink-0"><span className="block font-display text-[27px] font-bold leading-tight">4.5 ★</span><span className="text-[13.5px] text-soft">Google rating</span></p>
        </div>
        <div className="edge-fade marquee-wrap space-y-4"><LogoRow from={1} /><LogoRow from={8} reverse /></div>
      </section>

      <section className="wrap pb-6 pt-10 md:hidden">
        <h2 className="h2 mb-5">Services</h2>
        <ul className="space-y-3">
          {mobileServices.map(([t, d, h], i) => (
            <li key={t}><Link href={h} className="tile flex items-center gap-4 p-4"><span className="num">0{i + 1}</span><span className="flex-1"><span className="block font-semibold">{t}</span><span className="block text-sm text-soft">{d}</span></span><span aria-hidden="true">›</span></Link></li>
          ))}
        </ul>
      </section>

      <section className="wrap hidden pt-14 md:block">
        <div className="mb-8 flex items-end justify-between gap-8">
          <div><p className="eyebrow mb-2">Services</p><h2 className="h2 max-w-[640px] !text-[44px]">Everything your India HR compliance needs, under one roof</h2></div>
          <Link href="/services" className="ulink shrink-0" data-testid="link-all-services">View all services →</Link>
        </div>
        <div className="grid auto-rows-[minmax(190px,auto)] grid-cols-2 gap-4 lg:grid-cols-4">
          <Reveal className="col-span-2 row-span-2">
            <Link href="/services/labour-code-implementation" className="on-dark lift relative flex h-full min-h-[380px] flex-col overflow-hidden rounded-[20px] bg-navy p-8 text-white">
              <span className="eyebrow">Most requested</span>
              <h3 className="mt-4 max-w-[330px] text-[33px] font-bold leading-[1.15]">New Labour Code implementation</h3>
              <span className="mt-4 max-w-[410px] text-[16px] leading-relaxed text-ice">Salary restructuring for the 50% wage rule, updated policies, registers and standing orders – implemented with your HR and finance teams.</span>
              <span className="relative z-10 mt-auto pt-8 font-semibold">Explore implementation →</span>
              <span aria-hidden="true" className="absolute -bottom-1 right-6 font-display text-[136px] font-bold leading-none text-steel">50%</span>
            </Link>
          </Reveal>
          {bento.map(([n, t, d, h, tone], i) => (
            <Reveal key={t} delay={(i % 4) * 0.06}>
              <Link href={h} data-testid={`link-service-${n}`} className={cn('lift flex h-full flex-col rounded-[20px] border p-6', tone ? 'border-cream bg-cream' : 'border-line bg-white')}>
                <span className={cn('num', tone && '!bg-orange !text-navy')}>{n}</span>
                <h3 className="mt-4 text-[19px] font-bold leading-snug">{t}</h3>
                <span className="mt-1.5 text-[14.5px] leading-relaxed text-body">{d}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap space-y-3 md:hidden">
        <Link href="/foreign-subsidiaries" className="on-dark block rounded-[20px] bg-navy p-6 text-white"><span className="eyebrow">Foreign subsidiaries</span><h3 className="mt-2.5 text-[21px] font-bold leading-snug">Japanese, European and US companies in India</h3></Link>
        <Link href="/employer-of-record#quote" className="block rounded-[20px] bg-cream p-6"><span className="eyebrow">Employer of Record</span><h3 className="mt-2.5 text-[21px] font-bold leading-snug">Hire in India before you have an entity</h3></Link>
      </section>

      <section className="wrap hidden md:block md:pt-24">
        <h2 className="h2 mb-6">Who we work with</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {audiences.map(([k, t, d, cta, h, cls], i) => (
            <Reveal key={k} delay={i * 0.07}>
              <Link href={h} className={cn('lift flex h-full flex-col rounded-[20px] border border-transparent p-6 md:p-8 lg:min-h-[320px]', cls)}>
                <span className="eyebrow">{k}</span>
                <h3 className="mt-2.5 text-[23px] font-bold leading-[1.25] md:text-[25px]">{t}</h3>
                <span className="mt-3 text-[15.5px] leading-relaxed opacity-85">{d}</span>
                <span className="mt-auto pt-7 font-semibold">{cta}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap hidden gap-9 py-24 md:grid lg:grid-cols-[1fr_1.75fr] lg:gap-16">
        <div>
          <p className="eyebrow mb-2">How we work</p>
          <h2 className="h2">From first call to a clean compliance calendar</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-body">One relationship manager, one portal, and every due date tracked as a task with proof of filing.</p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2">
          {process.map(([t, d], i) => (
            <li key={t}><Reveal delay={(i % 2) * 0.08} className="h-full rounded-[20px] bg-mist p-6"><p className="font-display text-[42px] font-bold leading-none text-rust">0{i + 1}</p><h3 className="h3 mt-3">{t}</h3><p className="mt-1.5 text-[14.5px] leading-relaxed text-body">{d}</p></Reveal></li>
          ))}
        </ol>
      </section>

      <Stories />
      <Faqs />
      <section className="wrap py-10 md:hidden">
        <h2 className="h2 mb-3">FAQs</h2>
        <FaqList items={mobileFaqs} />
      </section>
      <section className="wrap pb-14 md:hidden">
        <div className="on-dark rounded-3xl bg-navy p-6 text-white">
          <h2 className="h2">Talk to a specialist this week</h2>
          <Link href="/contact" className="btn btn-orange mt-5 w-full">Book a consultation</Link>
        </div>
      </section>
      <div className="hidden pb-24 md:block"><CtaBand title="Talk to a labour law specialist this week" text="30-minute call, no obligation. Scheduled in your time zone – IST, JST, CET or US." /></div>
    </>
  );
}
