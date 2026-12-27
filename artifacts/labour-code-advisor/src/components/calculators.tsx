import { useState, type ReactNode } from 'react';

const CEILING = 15000;
const ESI_LIMIT = 21000;
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

interface Input { key: string; label: string; initial: string; options?: [value: string, label: string][] }
type Result = { rows: [string, string][]; note?: string };
interface Calc { inputs: Input[]; run: (v: Record<string, number>) => Result }

const capPf: Input = { key: 'cap', label: 'PF wage', initial: '1', options: [['1', 'Limit to ₹15,000'], ['0', 'On full Basic']] };
const pfWage = (basic: number, cap: number) => (cap ? Math.min(basic, CEILING) : basic);

const calculators: Record<string, Calc> = {
  'gratuity': {
    inputs: [{ key: 'wage', label: 'Last monthly Basic + DA (₹)', initial: '50000' }, { key: 'years', label: 'Completed years', initial: '6' }, { key: 'months', label: 'Extra months', initial: '0' }],
    run: ({ wage, years, months }) => {
      const counted = years + (months > 6 ? 1 : 0);
      const amount = (wage * 15 * counted) / 26;
      return { rows: [['Years counted', String(counted)], ['Gratuity by formula', inr(amount)], ['Statutory amount (up to ₹20 lakh)', inr(Math.min(amount, 2000000))]], note: years < 5 ? 'Under five years: payable only in specific cases, such as fixed-term employment, death or disablement.' : undefined };
    },
  },
  'ctc-salary-structure': {
    inputs: [{ key: 'ctc', label: 'Annual CTC (₹)', initial: '1200000' }, { key: 'basic', label: 'Basic + DA (% of CTC)', initial: '50' }, { key: 'hra', label: 'HRA (% of Basic)', initial: '40' }, capPf],
    run: ({ ctc, basic, hra, cap }) => {
      const b = (ctc * basic) / 100;
      const h = (b * hra) / 100;
      const pf = pfWage(b / 12, cap) * 0.12 * 12;
      const gratuity = b * 0.0481;
      const rest = ctc - b - h - pf - gratuity;
      const line = (label: string, n: number): [string, string] => [label, `${inr(n / 12)} / month · ${inr(n)} / year`];
      return {
        rows: [line('Basic + DA', b), line('HRA', h), line('Employer PF', pf), line('Gratuity provision', gratuity), line('Special allowance', rest)],
        note: rest < 0 ? 'These percentages add up to more than the CTC. Lower Basic or HRA.' : basic >= 50 ? 'Basic + DA is at least 50% of CTC.' : 'Basic + DA is below 50%. Excluded allowances may be added back to wages; ask us to review.',
      };
    },
  },
  'pf-esi-contribution': {
    inputs: [{ key: 'basic', label: 'Monthly Basic + DA (₹)', initial: '18000' }, { key: 'gross', label: 'Monthly ESI wages (₹)', initial: '20000' }, capPf],
    run: ({ basic, gross, cap }) => {
      const wage = pfWage(basic, cap);
      const eps = Math.min(basic, CEILING) * 0.0833;
      const covered = gross <= ESI_LIMIT;
      return { rows: [['Employee PF', inr(wage * 0.12)], ['Employer to pension (EPS)', inr(eps)], ['Employer to provident fund (EPF)', inr(Math.max(0, wage * 0.12 - eps))], ['Employee ESI', covered ? inr(Math.ceil(gross * 0.0075)) : 'Not covered'], ['Employer ESI', covered ? inr(Math.ceil(gross * 0.0325)) : 'Not covered']] };
    },
  },
  'in-hand-salary': {
    inputs: [{ key: 'gross', label: 'Monthly gross salary (₹)', initial: '60000' }, { key: 'basic', label: 'Monthly Basic + DA (₹)', initial: '30000' }, { key: 'pt', label: 'Professional tax (₹)', initial: '200' }, { key: 'tds', label: 'Monthly TDS (₹)', initial: '0' }, capPf],
    run: ({ gross, basic, pt, tds, cap }) => {
      const pf = pfWage(basic, cap) * 0.12;
      const esi = gross <= ESI_LIMIT ? Math.ceil(gross * 0.0075) : 0;
      return { rows: [['Provident Fund', inr(pf)], ['ESI', inr(esi)], ['Professional tax', inr(pt)], ['TDS', inr(tds)], ['Monthly take-home', inr(gross - pf - esi - pt - tds)]] };
    },
  },
  'bonus': {
    inputs: [{ key: 'wage', label: 'Monthly Basic + DA (₹)', initial: '18000' }, { key: 'min', label: 'Monthly minimum wage, if known (₹)', initial: '0' }, { key: 'months', label: 'Months worked in the year', initial: '12' }, { key: 'rate', label: 'Bonus rate (8.33 to 20%)', initial: '8.33' }],
    run: ({ wage, min, months, rate }) => {
      if (wage > ESI_LIMIT) return { rows: [['Statutory bonus', 'Not eligible']], note: 'Wages are above ₹21,000 a month.' };
      const base = Math.min(wage, Math.max(7000, min));
      const used = Math.min(20, Math.max(8.33, rate));
      return { rows: [['Calculation wage per month', inr(base)], ['Rate applied', `${used}%`], ['Bonus payable', inr((base * Math.min(12, months) * used) / 100)]] };
    },
  },
  'leave-encashment': {
    inputs: [{ key: 'wage', label: 'Monthly Basic + DA (₹)', initial: '40000' }, { key: 'days', label: 'Days of leave', initial: '30' }, { key: 'divisor', label: 'Days in a month', initial: '30', options: [['30', '30'], ['26', '26']] }],
    run: ({ wage, days, divisor }) => ({ rows: [['Per day', inr(wage / divisor)], ['Encashment amount', inr((wage / divisor) * days)]] }),
  },
  'minimum-wage-checker': {
    inputs: [{ key: 'paid', label: 'Monthly wage paid (₹)', initial: '' }, { key: 'min', label: 'Notified minimum wage (₹)', initial: '' }],
    run: ({ paid, min }) => !paid || !min
      ? { rows: [['Result', 'Enter both amounts']] }
      : { rows: [['Result', paid >= min ? 'Meets the rate entered' : 'Below the rate entered'], [paid >= min ? 'Above by' : 'Monthly shortfall', inr(Math.abs(paid - min))]] },
  },
};

export const hasCalculator = (slug: string) => slug in calculators;

export function Calculator({ slug }: { slug: string }): ReactNode {
  const calc = calculators[slug];
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(calc?.inputs.map((i) => [i.key, i.initial]) ?? []));
  if (!calc) return null;
  const numbers = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Math.max(0, Number(v) || 0)]));
  const result = calc.run(numbers);
  return (
    <div className="tile grid overflow-hidden lg:grid-cols-2">
      <form className="grid content-start gap-4 p-6 sm:grid-cols-2 md:p-8" onSubmit={(e) => e.preventDefault()}>
        {calc.inputs.map((input) => {
          const props = { id: `calc-${input.key}`, 'data-testid': `input-calc-${input.key}`, className: 'field', value: values[input.key], onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [input.key]: e.target.value })) };
          return (
            <div key={input.key}>
              <label htmlFor={props.id} className="mb-1.5 block text-[13.5px] font-semibold">{input.label}</label>
              {input.options ? <select {...props}>{input.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : <input {...props} type="number" min="0" step="any" inputMode="decimal" />}
            </div>
          );
        })}
      </form>
      <div className="on-dark bg-navy p-6 text-white md:p-8" aria-live="polite" data-testid="calc-result">
        <h2 className="text-[20px] font-bold">Estimate</h2>
        <dl className="mt-3">{result.rows.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-white/15 py-3"><dt className="text-ice">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl>
        {result.note && <p className="mt-4 text-[14.5px] text-orange">{result.note}</p>}
        <p className="mt-4 text-[13px] text-ice">An estimate only, not legal or tax advice.</p>
      </div>
    </div>
  );
}
