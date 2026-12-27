import { toolGroups } from './site';

export const toolSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const toolHref = (name: string) => `/resources/${toolSlug(name)}`;

export interface ToolPage {
  intro: string;
  points: [title: string, text: string][];
  table?: { caption: string; headers: string[]; rows: string[][]; note?: string };
  links?: [label: string, href: string][];
}

/** Keyed by tool slug. Figures that change by notification are deliberately not listed. */
export const toolPages: Record<string, ToolPage> = {
  'gratuity': {
    intro: 'Estimate the gratuity payable to an employee from their last drawn wages and length of service.',
    points: [
      ['Formula', 'Last drawn monthly wages × 15 ÷ 26 × years of service. More than six months in the final year counts as a full year.'],
      ['Eligibility', 'Usually five years of continuous service. Fixed-term employees qualify pro rata after one year. The five-year condition does not apply on death or disablement.'],
      ['Ceiling and tax', 'The calculator applies the ₹20 lakh ceiling. An employer may pay more; the excess is treated differently for tax.'],
    ],
  },
  'ctc-salary-structure': {
    intro: 'Split an annual CTC into salary components and check it against the 50% wage rule.',
    points: [
      ['The 50% wage rule', 'If excluded allowances exceed half of total remuneration, the excess is added back to wages.'],
      ['What is estimated', 'Employer PF at 12% of Basic and a gratuity provision of 4.81% of Basic. Whatever remains is shown as special allowance.'],
      ['Before you change pay', 'Treat this as a first check. A restructuring needs a review of every component, contract and state rule.'],
    ],
  },
  'pf-esi-contribution': {
    intro: 'Work out the monthly employee and employer contributions to Provident Fund and ESI.',
    points: [
      ['Provident Fund', 'Employee 12%. The employer’s 12% is split between the pension scheme (8.33%, on wages up to ₹15,000) and the provident fund. Administration and EDLI charges are extra.'],
      ['ESI', 'Employee 0.75% and employer 3.25%, where monthly wages are up to ₹21,000.'],
      ['Check current limits', 'Rates and wage ceilings are changed by notification. Confirm them before running payroll.'],
    ],
  },
  'in-hand-salary': {
    intro: 'See the monthly take-home pay after Provident Fund, ESI, Professional Tax and TDS.',
    points: [
      ['Provident Fund', '12% of Basic, with an option to limit it to the ₹15,000 wage ceiling.'],
      ['ESI', '0.75% of gross pay where it is up to ₹21,000 a month.'],
      ['PT and TDS', 'These depend on the state and the employee’s tax choices, so enter the amounts from your payroll.'],
    ],
  },
  'bonus': {
    intro: 'Check eligibility for statutory bonus and estimate the amount payable.',
    points: [
      ['Who is covered', 'Employees drawing wages up to ₹21,000 a month who have worked at least 30 days in the year.'],
      ['Rate', 'Between 8.33% and 20% of wages, depending on the allocable surplus.'],
      ['Calculation wage', '₹7,000 a month or the minimum wage, whichever is higher, but never more than the actual wage.'],
    ],
  },
  'leave-encashment': {
    intro: 'Estimate the value of unused leave at exit or during service.',
    points: [
      ['Method', 'Monthly Basic + DA ÷ 26 or 30 × days of leave. Use the divisor in your leave policy.'],
      ['Tax at exit', 'For non-government employees the exemption on retirement or resignation is capped at ₹25 lakh, subject to conditions.'],
      ['Tax during service', 'Leave encashed while still employed is normally taxable.'],
    ],
  },
  'state-wise-minimum-wages': {
    intro: 'Minimum wages are set separately by each state and by the Centre. We send you the rates in force for your locations.',
    points: [
      ['What decides the rate', 'State, zone or area, skill level, and in many states the type of employment.'],
      ['Revisions', 'The variable dearness allowance is commonly revised twice a year.'],
      ['Floor wage', 'Under the Code on Wages a state minimum wage cannot be below the national floor wage once notified.'],
    ],
    table: { caption: 'What to tell us for each location', headers: ['Detail', 'Example'], rows: [['State and city', 'Haryana, Gurugram'], ['Skill level', 'Unskilled, semi-skilled, skilled, highly skilled'], ['Type of work', 'Shop, office, factory, construction, security'], ['Effective month', 'The wage month you are paying']] },
  },
  'minimum-wage-checker': {
    intro: 'Compare a monthly wage with the notified minimum wage for the state, zone and skill level.',
    points: [
      ['Where to find the rate', 'Use the latest notification of the state labour department, or ask us for it.'],
      ['Compare like with like', 'Compare wages, not CTC. Allowances such as house rent may not count.'],
      ['If there is a shortfall', 'Arrears and penalties can apply. Correct the pay and record the difference paid.'],
    ],
  },
  'compare-states': {
    intro: 'Plan hiring across states by comparing what differs from one to another.',
    points: [['Minimum wages', 'Rates, zones and skill categories differ.'], ['Working time', 'State rules set daily hours, overtime and weekly off.'], ['Registrations', 'Shops Act, Professional Tax and Labour Welfare Fund are state matters.']],
    table: { caption: 'Five states at a glance', headers: ['State', 'Professional Tax', 'Labour Welfare Fund'], rows: [['Maharashtra', 'Yes', 'Yes'], ['Karnataka', 'Yes', 'Yes'], ['Gujarat', 'Yes', 'Yes'], ['Haryana', 'No', 'Yes'], ['Delhi', 'No', 'Yes']], note: 'Coverage within a state depends on the establishment and the employee. Ask us for current rates.' },
  },
  'rate-revision-alerts': {
    intro: 'Ask to be told when minimum wage rates change in the states where you employ people.',
    points: [['Choose your states', 'Tell us the states, skill levels and type of establishment.'], ['What we send', 'The new rate, its effective date and whether arrears are due.'], ['How to start', 'Send the request below. A specialist confirms the details with you.']],
  },
  'acts-rules': {
    intro: 'The main central labour laws, with the official source for the full text.',
    points: [['Check the commencement', 'Always confirm which sections and rules are in force for your state.'], ['State laws', 'Shops and Establishments, Professional Tax and Labour Welfare Fund are governed by state Acts.'], ['Need a reading?', 'We can explain how a provision applies to your establishment.']],
    table: { caption: 'The four Labour Codes', headers: ['Code', 'Covers'], rows: [['Code on Wages, 2019', 'Minimum wage, payment of wages, bonus, equal pay'], ['Industrial Relations Code, 2020', 'Trade unions, standing orders, disputes, retrenchment'], ['Code on Social Security, 2020', 'PF, ESI, gratuity, maternity, gig and platform workers'], ['OSH and Working Conditions Code, 2020', 'Registration, safety, hours, leave, contract labour']] },
    links: [['India Code (official Acts)', 'https://www.indiacode.nic.in'], ['Ministry of Labour & Employment', 'https://labour.gov.in']],
  },
  'statutory-forms-registers': {
    intro: 'The records employers are commonly asked to keep. Formats differ by Act and state, so ask us for the current one.',
    points: [['Electronic records', 'Registers can generally be kept electronically if they can be produced on demand.'], ['Retention', 'Keep records for the period set by the applicable rules.'], ['Inspection ready', 'Keep registers, returns and payment proofs together by month.']],
    table: { caption: 'Common registers and records', headers: ['Record', 'Used for'], rows: [['Employee register', 'Details of every worker'], ['Attendance register', 'Days and hours worked'], ['Wage register and wage slips', 'Pay, deductions and overtime'], ['Leave register', 'Leave earned and taken'], ['Fines, deductions and advances', 'Recoveries from wages'], ['Accident register', 'Workplace injuries']] },
    links: [['EPFO', 'https://www.epfindia.gov.in'], ['ESIC', 'https://www.esic.gov.in']],
  },
  'pt-lwf-rates': {
    intro: 'Where Professional Tax and Labour Welfare Fund apply. Ask us for the current slabs and due dates.',
    points: [['Professional Tax', 'A state tax deducted from salary. The Constitution caps it at ₹2,500 a year per person.'], ['Labour Welfare Fund', 'Contributions from employer and employee, monthly, half-yearly or yearly depending on the state.'], ['Multi-state payroll', 'Apply the rules of the employee’s work location.']],
    table: { caption: 'Applicability', headers: ['State', 'Professional Tax', 'Labour Welfare Fund'], rows: [['Maharashtra', 'Yes', 'Yes'], ['Karnataka', 'Yes', 'Yes'], ['Gujarat', 'Yes', 'Yes'], ['Haryana', 'No', 'Yes'], ['Delhi', 'No', 'Yes']] },
  },
  'holiday-list': {
    intro: 'Three national holidays apply across India. Other holidays are notified by each state and chosen under its rules.',
    points: [['State lists', 'Festival holidays differ by state and are announced for each year.'], ['Your policy', 'Publish your list before the year starts and follow any state filing requirement.'], ['Working on a holiday', 'Extra wages or a compensatory day off may be due.']],
    table: { caption: 'National holidays', headers: ['Date', 'Holiday'], rows: [['26 January', 'Republic Day'], ['15 August', 'Independence Day'], ['2 October', 'Gandhi Jayanti']] },
  },
  'compliance-calendar': {
    intro: 'The recurring central due dates most payroll teams track. State dates come on top of these.',
    points: [['Holidays and extensions', 'Due dates can move by notification.'], ['State items', 'Professional Tax, Labour Welfare Fund and Shops Act renewals vary by state.'], ['We can run it for you', 'Our compliance management service tracks each date and shares proof of filing.']],
    table: { caption: 'Recurring due dates', headers: ['Due', 'Item'], rows: [['7th of each month', 'TDS deposit (30 April for March)'], ['15th of each month', 'PF ECR and payment'], ['15th of each month', 'ESI contribution'], ['31 Jul, 31 Oct, 31 Jan, 31 May', 'Quarterly salary TDS returns'], ['31 January', 'PoSH annual report (common practice; check your district)']] },
    links: [['Compliance management service', '/services/compliance-management']],
  },
  'govt-notifications': {
    intro: 'Read labour notifications at their official source, or ask us which ones affect your establishment.',
    points: [['Central', 'The Gazette of India and the Ministry of Labour publish central notifications.'], ['State', 'Each state gazette and labour department publishes its own.'], ['Acting on a change', 'Note the effective date and whether it applies with retrospective effect.']],
    links: [['The Gazette of India', 'https://egazette.gov.in'], ['Ministry of Labour & Employment', 'https://labour.gov.in'], ['EPFO circulars', 'https://www.epfindia.gov.in'], ['ESIC circulars', 'https://www.esic.gov.in']],
  },
};

export const allTools = toolGroups.flatMap((group) => group.tools.map(([name, desc]) => ({ name, desc, group, slug: toolSlug(name) })));
