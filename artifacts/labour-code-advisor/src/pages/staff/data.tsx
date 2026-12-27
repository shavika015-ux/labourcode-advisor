import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListAdminRecordsQueryKey, useCreateAdminRecord, useListAdminRecords, useUpdateAdminRecord, type AdminRecord,
} from '@workspace/api-client-react';

export type Rec = AdminRecord;
type Kind = 'redirect' | 'email_template' | 'task' | 'ticket' | 'client' | 'time_entry' | 'attendance' | 'leave_request' | 'attendance_correction';
export interface Activity { type?: string; body?: string; author?: string; authorId?: string; staff?: boolean; createdAt?: string }

export const text = (value: unknown, fallback = '') => (typeof value === 'string' && value ? value : fallback);
export const num = (value: unknown) => Number(value) || 0;
export const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/** Local calendar date as YYYY-MM-DD. */
export const iso = (date = new Date()) => date.toLocaleDateString('en-CA');
export const day = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`);
export const addDays = (value: string, count: number) => {
  const date = day(value);
  date.setDate(date.getDate() + count);
  return iso(date);
};
export const weekStart = (value = iso()) => addDays(value, -((day(value).getDay() + 6) % 7));
export const short = (value: string) => day(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const weekday = (value: string) => day(value).toLocaleDateString('en-GB', { weekday: 'short' });
export const clockTime = (value: unknown) => (text(value) ? new Date(text(value)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '');
export const stamp = (value?: string) => {
  if (!value) return '';
  const date = iso(new Date(value));
  return `${date === iso() ? 'Today' : short(date)} ${clockTime(value)}`;
};
export const age = (value: string) => {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  return minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes / 1440)} d`;
};
export const hms = (seconds: number) => [seconds / 3600, (seconds % 3600) / 60, seconds % 60].map((part) => String(Math.floor(part)).padStart(2, '0')).join(':');

export const taskOpen = (task: Rec) => !['done', 'cancelled'].includes(task.status);
export const due = (task: Rec) => text(task.data.dueAt).slice(0, 10);
export const overdue = (task: Rec) => taskOpen(task) && due(task) !== '' && due(task) < iso();
export const ticketOpen = (ticket: Rec) => !['resolved', 'closed'].includes(ticket.status);
export const needsMe = (ticket: Rec) => ['open', 'in_progress'].includes(ticket.status);
export const priority = (ticket: Rec) => text(ticket.data.priority, 'medium').toLowerCase();
export const isHigh = (ticket: Rec) => ['high', 'urgent'].includes(priority(ticket));
export const code = (ticket: Rec) => `TCK-${String(ticket.id).padStart(4, '0')}`;
export const lastActivity = (ticket: Rec) => list<Activity>(ticket.data.activity).at(-1)?.createdAt ?? ticket.createdAt;

/** Leave days allowed per calendar year. */
export const ALLOWANCE = { casual: 5, sick: 4, earned: 2 } as const;
export const HOLIDAYS = [['2027-01-26', 'Republic Day'], ['2027-08-15', 'Independence Day'], ['2027-10-02', 'Gandhi Jayanti']];
export function leaveBalance(leave: Rec[]) {
  const year = iso().slice(0, 4);
  const left = Object.fromEntries(Object.entries(ALLOWANCE).map(([type, allowed]) => [type, allowed - leave
    .filter((item) => item.status === 'approved' && item.data.leaveType === type && text(item.data.from).startsWith(year))
    .reduce((sum, item) => sum + num(item.data.days), 0)])) as Record<keyof typeof ALLOWANCE, number>;
  return { ...left, total: left.casual + left.sick + left.earned };
}

function useRecords(kind: Kind) {
  return useListAdminRecords({ kind }, { query: { queryKey: getListAdminRecordsQueryKey({ kind }) } });
}

export function useStaffData() {
  const queries = {
    tasks: useRecords('task'), tickets: useRecords('ticket'), clients: useRecords('client'), time: useRecords('time_entry'),
    attendance: useRecords('attendance'), leave: useRecords('leave_request'), corrections: useRecords('attendance_correction'),
  };
  const all = Object.values(queries);
  const tickets = (queries.tickets.data ?? []).filter((ticket) => ticket.data.category !== 'staff_question');
  const time = queries.time.data ?? [];
  const attendance = queries.attendance.data ?? [];
  return {
    loading: all.some((query) => query.isLoading),
    error: all.some((query) => query.isError),
    retry: () => all.forEach((query) => void query.refetch()),
    tasks: queries.tasks.data ?? [],
    tickets,
    clients: [...(queries.clients.data ?? [])].sort((a, b) => a.id - b.id),
    time,
    attendance,
    leave: queries.leave.data ?? [],
    corrections: queries.corrections.data ?? [],
    running: time.find((entry) => entry.status === 'checked_in' && entry.data.timerStartedAt),
    today: attendance.find((record) => text(record.data.date) === iso()),
  };
}
export type StaffData = ReturnType<typeof useStaffData>;

/** Creates and updates records, then reloads the matching list. */
export function useSave() {
  const client = useQueryClient();
  const create = useCreateAdminRecord();
  const update = useUpdateAdminRecord();
  const reload = (kind: string) => client.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: kind as Kind }) });
  const failed = () => window.alert('Your change could not be saved. Please try again.');
  return {
    busy: create.isPending || update.isPending,
    add: (data: Parameters<typeof create.mutate>[0]['data'], done?: () => void) =>
      create.mutate({ data }, { onSuccess: () => { void reload(data.kind); done?.(); }, onError: failed }),
    patch: (record: Rec, changes: { status?: string; title?: string; assignedTo?: string | null; data?: Record<string, unknown> }, done?: () => void) =>
      update.mutate({ id: record.id, data: changes }, { onSuccess: () => { void reload(record.kind); done?.(); }, onError: failed }),
  };
}

export function useElapsed(entry?: Rec) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!entry) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [entry?.id]);
  return entry ? Math.max(0, Math.floor((now - new Date(text(entry.data.timerStartedAt)).getTime()) / 1000)) : 0;
}

export function useTimer(data: StaffData) {
  const save = useSave();
  const stop = (done?: () => void) => {
    const entry = data.running;
    if (!entry) return done?.();
    const hours = num(entry.data.durationHours) + (Date.now() - new Date(text(entry.data.timerStartedAt)).getTime()) / 3600000;
    save.patch(entry, { status: 'draft', data: { durationHours: Number(hours.toFixed(2)), timerStartedAt: null } }, done);
  };
  const start = (task: Rec) => stop(() => save.add({
    kind: 'time_entry', title: task.title, status: 'checked_in', clientId: task.clientId,
    data: { date: iso(), durationHours: 0, billable: task.clientId !== null, taskId: task.id, label: task.title, timerStartedAt: new Date().toISOString() },
  }));
  return { start, stop: () => stop(), busy: save.busy };
}

export type Presence = 'online' | 'busy' | 'offline';
export const presenceStyles: Record<Presence, { label: string; dot: string; text: string }> = {
  online: { label: 'Online', dot: 'bg-[#3ecf77]', text: 'text-[#7fdba2]' },
  busy: { label: 'Busy', dot: 'bg-[#e8912d]', text: 'text-[#f5b766]' },
  offline: { label: 'Offline', dot: 'bg-[#8fa3b5]', text: 'text-ice' },
};

/** Online status is kept on today's attendance record; going online also checks you in. */
export function usePresence(data: StaffData) {
  const save = useSave();
  const status: Presence = data.today?.status !== 'checked_in' ? 'offline'
    : data.today.data.presence === 'offline' || data.today.data.presence === 'busy' ? data.today.data.presence : 'online';
  const checkIn = (presence: Presence = 'online') => save.add({ kind: 'attendance', title: `Attendance · ${iso()}`, status: 'checked_in', data: { date: iso(), checkInAt: new Date().toISOString(), presence } });
  const set = (next: Presence) => {
    if (data.today) save.patch(data.today, { data: { presence: next } });
    else if (next !== 'offline') checkIn(next);
  };
  const checkOut = () => data.today && save.patch(data.today, { status: 'checked_out', data: { checkOutAt: new Date().toISOString(), presence: 'offline' } });
  return { status, set, checkIn, checkOut, busy: save.busy };
}
