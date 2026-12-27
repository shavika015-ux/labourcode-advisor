import { useState } from 'react';
import { Search } from 'lucide-react';
import { useLocation } from 'wouter';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EnquiryForm, emailField, nameField, type FormField } from '@/components/enquiry-form';
import { searchIndex } from '@/data/site';

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [q, setQ] = useState('');
  const [, navigate] = useLocation();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length
    ? searchIndex.filter((r) => words.every((w) => `${r.title} ${r.text}`.toLowerCase().includes(w))).slice(0, 8)
    : searchIndex.slice(0, 5);
  const go = (href: string) => { onOpenChange(false); setQ(''); navigate(href); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] max-w-[620px] translate-y-0 gap-0 overflow-hidden !rounded-2xl p-0">
        <DialogTitle className="sr-only">Search the site</DialogTitle>
        <DialogDescription className="sr-only">Find a service, page or article</DialogDescription>
        <form role="search" className="flex items-center gap-3 border-b border-line px-5" onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].href); }}>
          <Search size={19} className="shrink-0 text-soft" />
          <input autoFocus aria-label="Search services and pages" data-testid="input-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services and pages" className="h-16 w-full bg-transparent pr-8 text-[17px] !outline-none" />
        </form>
        <div className="max-h-[56vh] overflow-y-auto p-2" aria-live="polite">
          {results.map((r) => (
            <button key={r.href + r.title} type="button" data-testid={`link-search-${r.href}`} onClick={() => go(r.href)} className="flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3 text-left hover:bg-cream focus-visible:bg-cream">
              <span><span className="block font-semibold">{r.title}</span><span className="block text-sm text-soft">{r.text}</span></span>
              <span className="shrink-0 text-xs font-semibold text-rust">{r.kind}</span>
            </button>
          ))}
          {!results.length && (
            <div className="px-4 py-8 text-center">
              <p className="font-display text-lg font-bold">Nothing matches “{q}”</p>
              <button type="button" className="ulink mt-2" onClick={() => go('/services')}>Browse all services</button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const questionFields: FormField[] = [
  nameField, emailField,
  { name: 'message', label: 'Your question', placeholder: 'What would you like to know?', kind: 'textarea', required: true },
];

export function QuestionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-[520px] overflow-y-auto !rounded-2xl p-7">
        <DialogTitle className="font-display text-2xl font-bold">Ask us a question</DialogTitle>
        <DialogDescription className="text-body">A specialist replies by email within one business day.</DialogDescription>
        <EnquiryForm type="question" testId="question" fields={questionFields} submitLabel="Send question" />
      </DialogContent>
    </Dialog>
  );
}
