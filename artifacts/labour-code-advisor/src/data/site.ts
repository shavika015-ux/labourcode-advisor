import { serviceDetails, type QA, type ServicePackage, type Step } from './service-details';

export const EMAIL = 'hello@labourcodeadvisor.com';
export const READINESS = '/contact?topic=Free%20readiness%20check';
export const STATES = ['Maharashtra', 'Karnataka', 'Gujarat', 'Haryana', 'Delhi'];
export const OFFICES = ['New Delhi', 'Noida', 'Gurugram', 'Bhopal'];
export const COUNTRIES = ['Japan', 'Germany', 'France', 'United Kingdom', 'United States', 'South Korea'];
export const ARTICLE = '/insights/50-percent-wage-rule';

export interface Service {
  code: string;
  slug: string;
  name: string;
  desc: string;
}

export const serviceGroups: { name: string; services: Service[] }[] = [
  {
    name: 'Labour Code & compliance',
    services: [
      { code: 'LC', slug: 'labour-code-implementation', name: 'Labour Code implementation', desc: 'Salary restructuring, policies, registers' },
      { code: 'CM', slug: 'compliance-management', name: 'Compliance management', desc: 'PF, ESI, PT, LWF on a monthly calendar' },
      { code: 'AU', slug: 'labour-law-audit', name: 'Labour law audit', desc: 'Gap audits & due diligence' },
      { code: 'HR', slug: 'hr-policy-handbook', name: 'HR policy & handbook', desc: 'Code-compliant policies & standing orders' },
      { code: 'PS', slug: 'posh-compliance', name: 'PoSH compliance', desc: 'Policy, IC setup, training' },
      { code: 'RR', slug: 'registers-annual-returns', name: 'Registers & annual returns', desc: 'Digital registers, filed returns' },
      { code: 'TR', slug: 'labour-law-training', name: 'Labour law training', desc: 'For HR, payroll & managers' },
    ],
  },
  {
    name: 'Registrations & licences',
    services: [
      { code: 'PF', slug: 'epf-esic-registration', name: 'EPF & ESIC registration', desc: 'New codes, amendments, closures' },
      { code: 'SE', slug: 'shops-establishment', name: 'Shops & Establishment', desc: 'Registration & renewal, all states' },
      { code: 'CL', slug: 'contractor-clra-licence', name: 'Contractor (CLRA) licence', desc: 'Principal employer & contractor' },
      { code: 'FL', slug: 'factory-licence', name: 'Factory licence', desc: 'Under the OSH Code' },
      { code: 'PT', slug: 'pt-lwf', name: 'PT & LWF', desc: 'State-wise registration & returns' },
      { code: 'BW', slug: 'bocw-registration', name: 'BOCW registration', desc: 'Construction sites, workers & cess' },
      { code: 'TL', slug: 'trade-licence', name: 'Trade licence', desc: 'Municipal licence & renewals' },
    ],
  },
  {
    name: 'Payroll & people',
    services: [
      { code: 'PY', slug: 'payroll-outsourcing', name: 'Payroll outsourcing', desc: 'Accurate, on-time monthly payroll' },
      { code: 'EO', slug: 'employer-of-record', name: 'Employer of Record', desc: 'Hire without an Indian entity' },
      { code: 'CC', slug: 'contractor-compliance', name: 'Contractor compliance', desc: 'Vendor document verification' },
      { code: 'IN', slug: 'notice-inspection-support', name: 'Notice & inspection support', desc: 'Replies, hearings, closure' },
      { code: 'ST', slug: 'contract-staffing', name: 'Contract staffing', desc: 'Fixed-term & project staff' },
      { code: 'OE', slug: 'employee-onboarding-exit', name: 'Employee onboarding & exit', desc: 'Letters, enrolment, full & final' },
      { code: 'AL', slug: 'attendance-leave-management', name: 'Attendance & leave management', desc: 'Shifts, overtime, leave balances' },
    ],
  },
];

export const allServices = serviceGroups.flatMap((g) => g.services);
export const serviceHref = (s: Service) => (s.code === 'EO' ? '/employer-of-record' : `/services/${s.slug}`);
export const serviceByCode = (code: string) => allServices.find((s) => s.code === code);

export const lcSteps: Step[] = [
  { when: 'Week 1', title: 'Discovery', text: 'Collect salary data, policies and registrations.' },
  { when: 'Week 2', title: 'Gap report', text: 'Code-by-code findings with cost impact.' },
  { when: 'Weeks 3–5', title: 'Redesign', text: 'New structures, policies and letters approved.' },
  { when: 'Weeks 5–7', title: 'Implement', text: 'Payroll cut-over and employee communication.' },
  { when: 'Ongoing', title: 'Stay compliant', text: 'Monthly monitoring via the client portal.' },
];

export const lcPackages: ServicePackage[] = [
  { name: 'Assessment', forWho: 'Up to 200 employees', popular: false, items: ['Code-wise gap report', 'Salary impact model', 'One review call'] },
  { name: 'Implementation', forWho: '200 – 2,000 employees', popular: true, items: ['Everything in Assessment', 'Restructure & policies', 'Payroll cut-over support', 'Employee FAQ pack'] },
  { name: 'Enterprise', forWho: 'Multi-entity / multi-state', popular: false, items: ['Everything in Implementation', 'Group-wide rollout', 'HQ reporting', 'Dedicated manager'] },
];

export const lcFaqs: QA[] = [
  { q: 'What is the 50% wage rule?', a: 'Allowances above 50% of total remuneration are added back to wages, which raises PF, gratuity and other contributions.' },
  { q: 'Will take-home pay fall?', a: 'It can. We model options that balance employee take-home with employer cost and compliance.' },
  { q: 'Do you work with our payroll vendor?', a: 'Yes – we hand over a specification and validate the first payroll run.' },
  { q: 'Can you support multiple entities?', a: 'Yes, with one consolidated report for the group.' },
];

export const codesFaqs: QA[] = [
  { q: 'When did the Labour Codes come into force?', a: 'The four Codes are in force. How each provision applies to you also depends on the rules for your state, which we confirm in the readiness check.' },
  { q: 'Do state rules still matter?', a: 'Yes. States make their own rules under the Codes, for example on daily hours and overtime. We map the rules for every state you operate in.' },
  { q: 'How does the 50% rule affect gratuity?', a: 'Excluded allowances above 50% of remuneration are counted as wages. Gratuity is calculated on wages, so a higher wage base raises the provision.' },
  { q: 'Do existing registrations remain valid?', a: 'It depends on the registration and the state. We review each certificate and tell you what needs to change.' },
  { q: 'What should HR do first?', a: 'Start with a gap review of pay structures, policies, registers and contracts against each Code. The free 30-minute readiness check is a good first step.' },
];

export const homeFaqs: { name: string; items: QA[] }[] = [
  {
    name: 'General',
    items: [
      { q: 'Who do you work with?', a: 'Mid-size Indian companies (roughly 100 to 5,000 employees) and foreign subsidiaries operating in India, across all states.' },
      { q: 'Which states do you cover?', a: 'All Indian states and union territories, with offices in Delhi, Noida, Gurugram and Bhopal.' },
      { q: 'Can you work with our parent company abroad?', a: 'Yes. We report in English, schedule calls in your time zone and share monthly compliance summaries with HQ.' },
      { q: 'How quickly do you reply?', a: 'Within one business day, and faster around statutory due dates.' },
    ],
  },
  { name: 'New Labour Codes', items: [codesFaqs[4], ...lcFaqs] },
  {
    name: 'Employer of Record',
    items: [
      { q: 'What does an Employer of Record do?', a: 'We become the legal employer of your India staff and handle contracts, payroll, PF, ESI, PT, LWF, benefits, onboarding and exits. You manage the work.' },
      { q: 'How long does it take to hire?', a: 'Onboarding typically takes 7–10 days. Setting up your own entity usually takes 3–6 months.' },
      { q: 'How are we invoiced?', a: 'One monthly invoice in USD, EUR or JPY.' },
      { q: 'Can we move staff to our own entity later?', a: 'Yes. We transfer your staff to your own subsidiary when you are ready.' },
    ],
  },
  { name: 'Compliance & registrations', items: serviceDetails.CM.faqs },
  { name: 'Payroll', items: serviceDetails.PY.faqs.slice(0, 3) },
  {
    name: 'Client portal',
    items: [
      { q: 'What is the client portal for?', a: 'Tickets, documents and compliance status in one place, with proof of filing for every due date.' },
      { q: 'How do we share documents?', a: 'Securely through the client portal, with no email attachments needed.' },
      { q: 'How do we get access?', a: 'New clients can request portal access from the Log in menu or by writing to us.' },
      { q: 'Can we raise and track tickets?', a: 'Yes. Raise a ticket, attach files and follow every reply in the client portal.' },
    ],
  },
];

export const codes = [
  { id: 'code-on-wages', year: '2019', name: 'Code on Wages', short: 'Code on Wages', menu: 'Uniform wages, minimum & floor wage, bonus', text: 'One definition of wages, minimum and floor wage, timely payment and bonus.', replaces: 'Replaces: 4 laws incl. Minimum Wages & Payment of Bonus Acts' },
  { id: 'social-security-code', year: '2020', name: 'Code on Social Security', short: 'Social Security Code', menu: 'PF, ESI, gratuity, gig & platform workers', text: 'PF, ESI, gratuity, maternity benefit and coverage for gig & platform workers.', replaces: 'Replaces: 9 laws incl. EPF & ESI Acts' },
  { id: 'industrial-relations-code', year: '2020', name: 'Industrial Relations Code', short: 'Industrial Relations Code', menu: 'Standing orders, fixed-term, retrenchment', text: 'Standing orders, fixed-term employment, trade unions, lay-off and retrenchment.', replaces: 'Replaces: 3 laws incl. Industrial Disputes Act' },
  { id: 'osh-code', year: '2020', name: 'OSH & Working Conditions Code', short: 'OSH Code', menu: 'Single registration, safety, working hours', text: 'Single registration, licence and return; safety, working hours and leave.', replaces: 'Replaces: 13 laws incl. Factories & CLRA Acts' },
];

export const toolGroups = [
  {
    id: 'hr-calculators',
    name: 'HR calculators',
    tools: [
      ['Gratuity', 'Eligibility, amount and tax-exempt portion'],
      ['CTC & salary structure', 'Month-wise breakup with 50% wage-rule check'],
      ['PF & ESI contribution', 'Employee and employer contributions'],
      ['In-hand salary', 'Net pay after PF, ESI, PT and TDS'],
      ['Bonus', 'Eligibility and bonus payable'],
      ['Leave encashment', 'Amount and tax exemption'],
    ],
  },
  {
    id: 'minimum-wages',
    name: 'Minimum wages',
    tools: [
      ['State-wise minimum wages', 'Latest rates by state, zone and skill'],
      ['Minimum wage checker', 'Is a salary compliant in a given state?'],
      ['Compare states', 'All states side by side'],
      ['Rate revision alerts', 'Notice when minimum wage rates change'],
    ],
  },
  {
    id: 'e-library',
    name: 'E-library',
    tools: [
      ['Acts & Rules', 'Central and state labour laws'],
      ['Statutory forms & registers', 'Downloadable formats'],
      ['PT & LWF rates', 'State-wise rates and due dates'],
      ['Holiday list', 'State-wise, by year'],
      ['Compliance calendar', 'Monthly statutory due dates'],
      ['Govt. notifications', 'Latest circulars and notifications'],
    ],
  },
];

export const januaryDates = [
  ['15 Jan', 'PF ECR & ESI challan'],
  ['15 Jan', 'LWF half-yearly (select states)'],
  ['20 Jan', 'Professional tax (varies by state)'],
  ['31 Jan', 'TDS return Q3'],
];

export const articles = [
  { cat: 'EPF', mins: 6, title: 'Higher pension under EPS: what employers must verify', date: '8 Dec 2026', tone: 'cream' },
  { cat: 'EOR', mins: 9, title: 'EOR in India for Japanese companies: a practical guide', date: '2 Dec 2026', tone: 'tile' },
  { cat: 'Payroll', mins: 7, title: 'Gratuity provisioning after the Social Security Code', date: '25 Nov 2026', tone: 'navy' },
  { cat: 'ESI', mins: 5, title: 'ESI wage ceiling and coverage: common mistakes', date: '18 Nov 2026', tone: 'cream' },
  { cat: 'CLRA', mins: 8, title: 'Contractor compliance under the OSH Code', date: '10 Nov 2026', tone: 'tile' },
  { cat: 'PoSH', mins: 4, title: 'Annual PoSH report: format and due date', date: '1 Nov 2026', tone: 'navy' },
];

export const searchIndex: { title: string; text: string; href: string; kind: string }[] = [
  ...allServices.map((s) => ({ title: s.name, text: s.desc, href: serviceHref(s), kind: 'Service' })),
  { title: 'All services', text: '21 services across compliance, registrations and payroll', href: '/services', kind: 'Page' },
  { title: 'Foreign subsidiaries', text: 'HR and labour law support for overseas companies in India', href: '/foreign-subsidiaries', kind: 'Page' },
  { title: 'New Labour Codes', text: 'The four Codes, key changes, FAQs', href: '/new-labour-codes', kind: 'Page' },
  ...codes.map((c) => ({ title: c.name, text: c.text, href: `/new-labour-codes#${c.id}`, kind: 'Code' })),
  { title: 'The 50% wage rule explained with a worked CTC example', text: 'Code on Wages, PF, gratuity, take-home pay', href: ARTICLE, kind: 'Article' },
  { title: 'Insights', text: 'Labour Codes, compliance and payroll explained', href: '/insights', kind: 'Page' },
  { title: 'Free HR tools & labour law library', text: 'Calculators gratuity CTC minimum wages acts forms holiday list', href: '/resources', kind: 'Page' },
  { title: 'Careers', text: 'Jobs, join the team', href: '/careers', kind: 'Page' },
  ...toolGroups.flatMap((g) => g.tools.map(([name, desc]) => ({ title: name, text: desc, href: `/resources/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, kind: 'Tool' }))),
  { title: 'About us', text: 'Leadership, team and partner network', href: '/about', kind: 'Page' },
  { title: 'Contact & book a consultation', text: 'Offices, phone, email, 30-minute call', href: '/contact', kind: 'Page' },
];
