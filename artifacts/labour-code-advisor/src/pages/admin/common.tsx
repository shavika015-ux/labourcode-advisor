import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useStaffData, type StaffData } from '../staff/data';

export async function api<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body ? 'POST' : 'GET', credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
  return data as T;
}

export interface Member { id: string; name: string; role: string }

export function useTeam() {
  const query = useQuery({ queryKey: ['team'], queryFn: () => api<Member[]>('/admin/team') });
  const team = query.data ?? [];
  const nameOf = (id?: string | null) => (id ? team.find((m) => m.id === id)?.name ?? 'Team member' : 'Unassigned');
  return { team, nameOf };
}

/** Loads all workspace records, with a loading and retry state around the page. */
export function WithData({ children }: { children: (data: StaffData) => ReactNode }) {
  const data = useStaffData();
  if (data.loading) return <p role="status" className="sw-panel p-6 text-sm">Loading…</p>;
  if (data.error) return <div role="alert" className="sw-panel p-6 text-sm">This view couldn’t load. <button type="button" className="font-bold underline" onClick={data.retry}>Try again</button></div>;
  return <>{children(data)}</>;
}

export const roleLabels: Record<string, string> = { super_admin: 'Super Admin', manager: 'Manager', executive: 'Executive', content_editor: 'Content Editor', client_user: 'Client user', unassigned: 'Unassigned' };
export const initials = (name: string) => name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
export const Avatar = ({ name }: { name: string }) => <span title={name} className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">{initials(name)}</span>;
export const label = 'block text-[11px] font-bold text-[#41576b]';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="w-full max-w-[560px] rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-navy">{title}</h2><button type="button" aria-label="Close" autoFocus onClick={onClose}><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  // A leading = + - @ would run as a formula in Excel.
  const cell = (value: string | number) => `"${String(value).replace(/^(?=[=+\-@])/, "'").replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\n')}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
