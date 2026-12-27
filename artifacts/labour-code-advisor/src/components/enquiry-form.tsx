import { useId, useMemo, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Loader2 } from 'lucide-react';
import { useCreateEnquiry, type EnquiryInput, type EnquiryInputType } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';
import { EMAIL } from '@/data/site';

type TextName = 'name' | 'email' | 'phone' | 'company' | 'service' | 'headcount' | 'location' | 'message' | 'country';

export interface FormField {
  name: TextName;
  label: string;
  placeholder?: string;
  kind?: 'text' | 'email' | 'phone' | 'select' | 'textarea';
  options?: string[];
  required?: boolean;
  half?: boolean;
}

const LIMITS: Record<TextName, number> = {
  name: 120, email: 254, phone: 30, company: 160, service: 160, headcount: 60, location: 100, message: 3500, country: 60,
};
const CODES = ['+91 IN', '+81 JP', '+49 DE', '+33 FR', '+44 UK', '+1 US', '+82 KR'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const schemaFor = (fields: FormField[], consent: boolean) => {
  const text = (name: TextName) => {
    const field = fields.find((f) => f.name === name);
    let s = z.string().trim().max(LIMITS[name], 'Please shorten this.');
    if (field?.required) s = s.min(1, `Enter ${name === 'email' ? 'your work email' : field.label.toLowerCase()}.`);
    return s;
  };
  return z.object({
    name: text('name'),
    email: text('email').regex(EMAIL_RE, 'Enter a valid email, like name@company.com.'),
    phone: text('phone').refine((v) => !v || /^[\d\s()-]{6,}$/.test(v), 'Enter a valid phone number.'),
    company: text('company'),
    service: text('service'),
    headcount: text('headcount'),
    location: text('location'),
    message: text('message'),
    country: text('country'),
    code: z.string(),
    consent: z.boolean().refine((v) => v || !consent, 'Please tick this box so we can contact you.'),
  });
};
type Values = z.infer<ReturnType<typeof schemaFor>>;

export const nameField: FormField = { name: 'name', label: 'Full name', placeholder: 'Your name', required: true };
export const emailField: FormField = { name: 'email', label: 'Work email', placeholder: 'name@company.com', kind: 'email', required: true };
export const phoneField: FormField = { name: 'phone', label: 'Phone', placeholder: 'Phone number', kind: 'phone' };

interface Props {
  type: EnquiryInputType;
  fields: FormField[];
  submitLabel: string;
  testId: string;
  defaults?: Partial<Values>;
  /** Fixed values added to what the visitor typed. */
  extra?: Partial<EnquiryInput>;
  /** Context lines put above the visitor's message. */
  context?: string;
  consent?: string;
  note?: ReactNode;
  dark?: boolean;
  button?: 'orange' | 'navy';
  success?: string;
  blocked?: string;
}

export function EnquiryForm({
  type, fields, submitLabel, testId, defaults, extra, context, consent, note, dark, button = 'orange',
  success = 'We reply within one business day.', blocked,
}: Props) {
  const uid = useId();
  const schema = useMemo(() => schemaFor(fields, !!consent), [fields, consent]);
  const mutation = useCreateEnquiry();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '', email: '', phone: '', company: '', service: '', headcount: '', location: '', message: '', country: '',
      code: '+91 IN', consent: false, ...defaults,
    },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((v) => {
    if (blocked) return;
    const data: EnquiryInput = { type, email: v.email };
    if (v.name) data.name = v.name;
    if (v.phone) data.phone = `${v.code.split(' ')[0]} ${v.phone}`;
    if (v.company) data.company = v.company;
    if (v.service) data.service = v.service;
    if (v.headcount) data.headcount = v.headcount;
    const location = [v.location, v.country && `HQ: ${v.country}`].filter(Boolean).join(' · ');
    if (location) data.location = location;
    const message = [context, v.message].filter(Boolean).join('\n\n');
    if (message) data.message = message;
    mutation.mutate({ data: { ...data, ...extra } });
  });

  if (mutation.isSuccess) {
    return (
      <div role="status" data-testid={`status-success-${testId}`} className={cn('rounded-xl p-6', dark ? 'bg-steel text-white' : 'bg-mist text-navy')}>
        <span className="mb-4 grid size-11 place-items-center rounded-xl bg-orange text-navy"><Check size={22} /></span>
        <p className="font-display text-xl font-bold">Thank you. We have your request.</p>
        <p className={cn('mt-2 text-[15px] leading-relaxed', dark ? 'text-ice' : 'text-body')}>
          {success} Your reference is #{mutation.data.id}.
        </p>
        <button type="button" data-testid={`button-again-${testId}`} onClick={() => { mutation.reset(); form.reset(); }} className={cn('mt-4 text-sm font-semibold underline underline-offset-4', dark ? 'text-orange' : 'text-rust')}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate data-testid={`form-${testId}`} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const id = `${uid}-${f.name}`;
        const error = errors[f.name]?.message;
        const common = {
          id, 'data-testid': `input-${testId}-${f.name}`, 'aria-invalid': !!error,
          'aria-describedby': error ? `${id}-error` : undefined, className: 'field',
        } as const;
        return (
          <div key={f.name} className={f.half ? '' : 'sm:col-span-2'}>
            <div className={f.kind === 'phone' ? 'grid grid-cols-[108px_1fr] gap-3' : ''}>
              {f.kind === 'phone' && (
                <div>
                  <label htmlFor={`${id}-code`} className="mb-1.5 block text-[13.5px] font-semibold">Code</label>
                  <select id={`${id}-code`} data-testid={`select-${testId}-code`} className="field !px-2" {...form.register('code')}>
                    {CODES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-semibold">{f.label}</label>
                {f.kind === 'select' ? (
                  <select {...common} {...form.register(f.name)}>
                    {f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : f.kind === 'textarea' ? (
                  <textarea rows={3} placeholder={f.placeholder} {...common} {...form.register(f.name)} />
                ) : (
                  <input
                    type={f.kind === 'email' ? 'email' : f.kind === 'phone' ? 'tel' : 'text'}
                    autoComplete={f.kind === 'email' ? 'email' : f.kind === 'phone' ? 'tel-national' : f.name === 'name' ? 'name' : f.name === 'company' ? 'organization' : undefined}
                    placeholder={f.placeholder}
                    {...common}
                    {...form.register(f.name)}
                  />
                )}
              </div>
            </div>
            {error && <p id={`${id}-error`} className={cn('mt-1.5 text-[13px] font-medium', dark ? 'text-[#ffc9bf]' : 'text-[#b3261e]')}>{error}</p>}
          </div>
        );
      })}
      {consent && (
        <div className="sm:col-span-2">
          <label className={cn('flex cursor-pointer items-start gap-2.5 py-1 text-[13px] leading-snug', dark ? 'text-ice' : 'text-body')}>
            <input type="checkbox" data-testid={`checkbox-${testId}-consent`} aria-invalid={!!errors.consent} className="mt-0.5 size-4 shrink-0 accent-[#e8912d]" {...form.register('consent')} />
            {consent}
          </label>
          {errors.consent && <p className={cn('mt-1 text-[13px] font-medium', dark ? 'text-[#ffc9bf]' : 'text-[#b3261e]')}>{errors.consent.message}</p>}
        </div>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={mutation.isPending || !!blocked} data-testid={`button-submit-${testId}`} className={cn('btn w-full', button === 'orange' ? 'btn-orange' : 'btn-navy')}>
          {mutation.isPending && <Loader2 size={18} className="animate-spin" />}
          {mutation.isPending ? 'Sending' : blocked ?? submitLabel}
        </button>
        {mutation.isError && (
          <p role="alert" data-testid={`status-error-${testId}`} className={cn('mt-3 text-sm font-medium', dark ? 'text-[#ffc9bf]' : 'text-[#b3261e]')}>
            That did not go through. Please try again, or write to <a className="underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>
        )}
        {note && <p className={cn('mt-3 text-center text-[12.5px]', dark ? 'text-ice' : 'text-soft')}>{note}</p>}
      </div>
    </form>
  );
}

export function NewsletterForm({ dark, testId }: { dark?: boolean; testId: string }) {
  const id = useId();
  const mutation = useCreateEnquiry();
  const form = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: z.string().trim().max(254).regex(EMAIL_RE, 'Enter a valid email address.') })),
    defaultValues: { email: '' },
  });
  if (mutation.isSuccess) {
    return <p role="status" data-testid={`status-success-${testId}`} className={cn('flex items-center gap-2 font-semibold', dark ? 'text-white' : 'text-navy')}><Check size={18} className="text-orange" /> You are on the list. Thank you.</p>;
  }
  const error = form.formState.errors.email?.message ?? (mutation.isError ? 'That did not go through. Please try again.' : undefined);
  return (
    <form noValidate data-testid={`form-${testId}`} onSubmit={form.handleSubmit(({ email }) => mutation.mutate({ data: { type: 'newsletter', email } }))}>
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">Work email</label>
        <input
          id={id} type="email" autoComplete="email" data-testid={`input-${testId}-email`} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined}
          placeholder={dark ? 'Work email for monthly labour-law updates' : 'Work email'}
          className={cn('field min-w-0 flex-1', dark && '!border-[#27425f] !bg-[#122c48] !text-white placeholder:!text-[#a9b8c8]')}
          {...form.register('email')}
        />
        <button type="submit" disabled={mutation.isPending} data-testid={`button-submit-${testId}`} className="btn btn-orange btn-sm shrink-0">
          {mutation.isPending ? 'Sending' : 'Subscribe'}
        </button>
      </div>
      {error && <p id={`${id}-e`} role="alert" className={cn('mt-2 text-[13px] font-medium', dark ? 'text-[#ffc9bf]' : 'text-[#b3261e]')}>{error}</p>}
    </form>
  );
}

const proposalConsent = 'I agree to be contacted about this enquiry and to my details being used for it (DPDP Act, 2023).';

export function ProposalForm({ service, serviceOptions, sizeOptions, state, pkg }: {
  service: string; serviceOptions?: string[]; sizeOptions?: string[]; state?: string; pkg?: string;
}) {
  const fields = useMemo<FormField[]>(() => [
    nameField, emailField, phoneField,
    sizeOptions
      ? { name: 'headcount', label: 'Company size', kind: 'select', options: sizeOptions }
      : { name: 'service', label: 'Service', kind: 'select', options: serviceOptions },
  ], [serviceOptions, sizeOptions]);
  return (
    <div id="proposal" className="rounded-2xl bg-white p-6 text-navy shadow-[0_24px_60px_-20px_rgba(4,16,30,.55)] md:p-7">
      <h2 className="mb-4 text-[21px] font-bold">Get a proposal</h2>
      {(pkg || state) && (
        <p data-testid="text-proposal-context" className="mb-4 rounded-lg bg-cream px-3.5 py-2.5 text-sm font-medium">
          {[pkg && `Package: ${pkg}`, state && `State: ${state}`].filter(Boolean).join(' · ')}
        </p>
      )}
      <EnquiryForm
        type="proposal" testId="proposal" fields={fields} submitLabel="Request proposal"
        defaults={sizeOptions ? { headcount: '100 – 500 employees' } : { service }}
        extra={{ ...(sizeOptions ? { service } : {}), ...(state ? { location: state } : {}) }}
        context={pkg ? `Package requested: ${pkg}` : undefined}
        consent={proposalConsent} note="We reply within 1 business day"
      />
    </div>
  );
}
