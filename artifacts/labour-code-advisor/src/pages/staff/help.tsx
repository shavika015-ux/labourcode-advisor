import { useState, type FormEvent } from 'react';
import { useUser } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { useSave, type StaffData } from './data';
import { Nothing, Pill, Title } from './ui';

const SOPS: [string, string, string[]][] = [
  ['Replying to a client ticket', 'Tickets', ['Open My tickets and pick the ticket.', 'Use an internal note for anything the client should not see.', 'Reply to the client. The status changes to Waiting on client.', 'Set the status to Resolved when the client confirms.']],
  ['Asking for a ticket to be reassigned', 'Tickets', ['Open the ticket.', 'Add an internal note with where things stand.', 'Choose “Ask manager to reassign”.', 'Keep working on it until your manager moves it.']],
  ['PF ECR and challan – monthly', 'Compliance', ['Collect the month’s wage and joiner/leaver data.', 'Check UAN and KYC for new joiners.', 'Upload the ECR on the EPFO portal and generate the challan.', 'Pay by the 15th of the following month and save the receipt.']],
  ['ESI challan – monthly', 'Compliance', ['Confirm covered employees and wages.', 'Enter the monthly contribution on the ESIC portal.', 'Generate and pay the challan by the 15th of the following month.', 'Save the challan and receipt to the client’s record.']],
  ['Replying to an inspection notice', 'Compliance', ['Note the authority, date and reply deadline.', 'Tell your manager the same day.', 'Collect the registers and returns the notice asks for.', 'Get the draft reply reviewed before it is sent.']],
  ['Submitting your timesheet', 'Attendance', ['Open Attendance & Time.', 'Add any time you did not track with the timer.', 'Check each row has the right client and billable setting.', 'Choose “Submit to my manager” at the end of the week.']],
  ['Applying for leave', 'Attendance', ['Open Leave & Regularisation.', 'Choose the leave type and dates.', 'Add a short reason and send it to your manager.', 'Watch the request status for the decision.']],
  ['Handling client documents safely', 'Data', ['Open files only from the ticket or client record.', 'Do not forward them from personal email or chat apps.', 'Delete local copies when the work is done.', 'Report a wrong recipient to your manager at once.']],
];

export function HelpPage(_: { data: StaffData }) {
  const { user } = useUser();
  const save = useSave();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [active, setActive] = useState(SOPS[0][0]);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [sent, setSent] = useState(false);
  const shown = SOPS.filter(([title, group, steps]) => (category === 'All' || group === category) && `${title} ${group} ${steps.join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  const selected = shown.find(([title]) => title === active) ?? shown[0];

  const ask = (event: FormEvent) => {
    event.preventDefault();
    const message = question.trim();
    save.add({ kind: 'ticket', title: `Staff question · ${message.slice(0, 100)}`, status: 'open', assignedTo: user?.id ?? null, data: { message, category: 'staff_question', activity: [] } }, () => { setQuestion(''); setAsking(false); setSent(true); });
  };

  return (
    <>
      <Title title="Help & SOPs" sub="How we do things, and who to ask" />
      <input aria-label="Search SOPs" className="sw-field mb-3 max-w-md" placeholder="Search, e.g. PF or leave" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="mb-3 flex flex-wrap gap-1.5">{['All', 'Tickets', 'Compliance', 'Attendance', 'Data'].map((item) => <Pill key={item} active={category === item} onClick={() => setCategory(item)}>{item}</Pill>)}</div>
      <div className="grid items-start gap-3 lg:grid-cols-[320px_1fr]">
        <ul className="sw-panel divide-y divide-[#edf0f2] overflow-hidden">
          {shown.map(([title, group]) => (
            <li key={title}><button type="button" aria-pressed={selected?.[0] === title} onClick={() => setActive(title)} className={cn('w-full border-l-[3px] px-4 py-3 text-left', selected?.[0] === title ? 'border-orange bg-[#fdf1e2]' : 'border-transparent hover:bg-[#f8f9f8]')}><b className="block text-[12.5px] text-navy">{title}</b><span className="text-[11px] text-[#6b7d8d]">{group}</span></button></li>
          ))}
          {!shown.length && <Nothing>No guide matches your search</Nothing>}
        </ul>
        <div className="space-y-3">
          {selected && (
            <article className="sw-panel p-5">
              <p className="text-[11px] font-bold text-rust">{selected[1]}</p>
              <h2 className="text-[18px] font-bold text-navy">{selected[0]}</h2>
              <ol className="mt-3 space-y-2.5">{selected[2].map((step, i) => <li key={step} className="flex gap-3 text-[12.5px] text-navy"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">{i + 1}</span>{step}</li>)}</ol>
            </article>
          )}
          <section className="sw-panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="text-[13.5px] font-bold text-navy">Still stuck?</h3><p className="text-[11.5px] text-[#6b7d8d]">Ask your manager. Your question is saved in the workspace; no email is sent.</p></div>
              <button type="button" className="sw-button" onClick={() => { setAsking(!asking); setSent(false); }}>Ask my manager</button>
            </div>
            {asking && <form onSubmit={ask} className="mt-3"><textarea required aria-label="Your question" maxLength={4000} className="sw-field min-h-20" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What do you need guidance on?" /><button type="submit" className="sw-button sw-button-primary mt-2" disabled={!question.trim() || save.busy}>Send question</button></form>}
            {sent && <p role="status" className="mt-2 text-[12px] font-bold text-[#1f7a45]">Your question has been recorded.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
