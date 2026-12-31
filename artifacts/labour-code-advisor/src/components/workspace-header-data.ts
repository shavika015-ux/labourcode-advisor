import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getListCmsPagesQueryKey,
  getListAdminRecordsQueryKey,
  useCreateAdminRecord,
  useListAdminLeads,
  useListAdminRecords,
  useListCmsPages,
  useUpdateAdminRecord,
  type AdminRecord,
} from '@workspace/api-client-react';
import { useUser } from '@/lib/auth-context';
import { due, isHigh, iso, overdue, taskOpen, text, ticketOpen } from '@/pages/staff/data';

export interface HeaderSearchItem {
  id: string;
  kind: string;
  title: string;
  detail: string;
  href: string;
}

export interface HeaderNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
}

export interface HeaderAttendance {
  status: 'checked_in' | 'checked_out' | 'not_checked_in';
  checkInAt?: string;
  checkOutAt?: string;
}

const EMPLOYEE_ROLES = new Set(['super_admin', 'admin', 'owner', 'manager', 'executive', 'content_editor']);
const OPERATION_ROLES = new Set(['super_admin', 'admin', 'owner', 'manager', 'executive']);
const CLIENT_ROLES = new Set(['client', 'client_user']);
const CMS_ROLES = new Set(['super_admin', 'admin', 'owner', 'manager', 'content_editor']);

function recordItems(records: AdminRecord[], kind: string, baseHref: (record: AdminRecord) => string): HeaderSearchItem[] {
  return records.map((record) => ({
    id: `${kind}-${record.id}`,
    kind,
    title: record.title,
    detail: kind === 'Ticket'
      ? `TCK-${String(record.id).padStart(4, '0')} · ${record.status.replaceAll('_', ' ')} · ${text(record.data.category, 'Support')}`
      : `${kind} · ${record.status.replaceAll('_', ' ')}`,
    href: baseHref(record),
  }));
}

export function useWorkspaceHeaderData() {
  const { user } = useUser();
  const role = user?.role ?? '';
  const employee = EMPLOYEE_ROLES.has(role);
  const operations = OPERATION_ROLES.has(role);
  const client = CLIENT_ROLES.has(role);
  const operationsOrClient = operations || client;
  const canSearchCms = CMS_ROLES.has(role);

  const leadsQuery = useListAdminLeads(undefined, {
    query: { enabled: operations, staleTime: 30_000 },
  });
  const cmsPagesQuery = useListCmsPages(undefined, {
    query: { enabled: canSearchCms, queryKey: getListCmsPagesQueryKey(), staleTime: 30_000 },
  });
  const clientsQuery = useListAdminRecords({ kind: 'client' }, {
    query: { enabled: operationsOrClient, queryKey: getListAdminRecordsQueryKey({ kind: 'client' }), staleTime: 30_000 },
  });
  const ticketsQuery = useListAdminRecords({ kind: 'ticket' }, {
    query: { enabled: operationsOrClient, queryKey: getListAdminRecordsQueryKey({ kind: 'ticket' }), staleTime: 30_000 },
  });
  const tasksQuery = useListAdminRecords({ kind: 'task' }, {
    query: { enabled: operations, queryKey: getListAdminRecordsQueryKey({ kind: 'task' }), staleTime: 30_000 },
  });
  const attendanceQuery = useListAdminRecords({ kind: 'attendance' }, {
    query: { enabled: employee, queryKey: getListAdminRecordsQueryKey({ kind: 'attendance' }), staleTime: 30_000 },
  });

  const queryClient = useQueryClient();
  const create = useCreateAdminRecord();
  const update = useUpdateAdminRecord();
  const [attendanceError, setAttendanceError] = useState('');

  const leads = leadsQuery.data ?? [];
  const cmsPages = cmsPagesQuery.data ?? [];
  const clientsList = clientsQuery.data ?? [];
  const tickets = (ticketsQuery.data ?? []).filter((ticket) => client || ticket.data.category !== 'staff_question');
  const tasks = tasksQuery.data ?? [];
  const attendanceRows = attendanceQuery.data ?? [];
  const today = iso();
  const todayAttendance = attendanceRows.find((record) =>
    record.assignedTo === user?.id && text(record.data.date) === today,
  );

  const searchItems: HeaderSearchItem[] = [
    ...leads.map((lead) => ({
      id: `lead-${lead.id}`,
      kind: 'Lead',
      title: lead.company || lead.name || lead.email,
      detail: `Lead · ${lead.service || lead.leadStage.replaceAll('_', ' ')} · ${lead.email}`,
      href: `/portal/admin/leads?id=${lead.id}`,
    })),
    ...cmsPages.map((page) => ({
      id: `page-${page.id}`,
      kind: 'Page',
      title: page.title,
      detail: `${page.status} · ${page.path}`,
      href: `/portal/admin/cms/pages/${page.id}`,
    })),
    ...recordItems(clientsList, 'Client', (record) =>
      client ? '/portal/client' : `/portal/admin/clients?id=${record.id}`,
    ),
    ...recordItems(tickets, 'Ticket', (record) =>
      client ? `/portal/client/tickets/${record.id}`
        : employee && !operations ? `/portal/staff/tickets?id=${record.id}` : `/portal/admin/tickets?id=${record.id}`,
    ),
    ...recordItems(tasks, 'Task', (record) =>
      `${role === 'executive' ? '/portal/staff/tasks' : '/portal/admin/tasks'}?search=${encodeURIComponent(record.title)}`,
    ),
  ];

  const notifications: HeaderNotification[] = client
    ? tickets.filter((ticket) => ticket.status === 'waiting_on_client').map((ticket) => ({
      id: `client-ticket-${ticket.id}`,
      title: 'A ticket is waiting for your reply',
      detail: ticket.title,
      href: `/portal/client/tickets/${ticket.id}`,
    }))
    : [
      ...tickets.filter((ticket) => ticketOpen(ticket) && isHigh(ticket)).map((ticket) => ({
        id: `urgent-ticket-${ticket.id}`,
        title: 'High-priority ticket',
        detail: ticket.title,
        href: employee && !operations ? `/portal/staff/tickets?id=${ticket.id}` : `/portal/admin/tickets?id=${ticket.id}`,
      })),
      ...tasks.filter((task) => taskOpen(task) && (overdue(task) || due(task) === today)).map((task) => ({
        id: `task-${task.id}`,
        title: overdue(task) ? 'Overdue task' : 'Task due today',
        detail: task.title,
        href: role === 'executive' ? '/portal/staff/tasks' : '/portal/admin/tasks',
      })),
      ...leads.filter((lead) => {
        const age = Date.now() - Date.parse(lead.createdAt);
        return lead.leadStage === 'new' && age >= 0 && age < 86_400_000;
      }).map((lead) => ({
        id: `new-lead-${lead.id}`,
        title: 'New enquiry',
        detail: lead.company || lead.name || lead.email,
        href: `/portal/admin/leads?id=${lead.id}`,
      })),
    ].slice(0, 12);

  const invalidateAttendance = () => {
    setAttendanceError('');
    void queryClient.invalidateQueries({ queryKey: getListAdminRecordsQueryKey({ kind: 'attendance' }) });
  };

  const checkIn = () => {
    if (!user?.id || todayAttendance?.status === 'checked_in' || attendanceQuery.isLoading || create.isPending) return;
    setAttendanceError('');
    create.mutate({
      data: {
        kind: 'attendance',
        title: `Attendance · ${today}`,
        status: 'checked_in',
        assignedTo: user.id,
        data: { date: today, checkInAt: new Date().toISOString(), presence: 'online' },
      },
    }, {
      onSuccess: invalidateAttendance,
      onError: () => setAttendanceError('Check-in could not be saved. Please try again.'),
    });
  };

  const checkOut = () => {
    if (!todayAttendance || todayAttendance.status !== 'checked_in' || update.isPending) return;
    setAttendanceError('');
    update.mutate({
      id: todayAttendance.id,
      data: { status: 'checked_out', data: { checkOutAt: new Date().toISOString(), presence: 'offline' } },
    }, {
      onSuccess: invalidateAttendance,
      onError: () => setAttendanceError('Check-out could not be saved. Please try again.'),
    });
  };

  const attendance: HeaderAttendance | undefined = !employee || attendanceQuery.isLoading ? undefined : todayAttendance
    ? {
      status: todayAttendance.status === 'checked_out' ? 'checked_out' : 'checked_in',
      checkInAt: text(todayAttendance.data.checkInAt) || undefined,
      checkOutAt: text(todayAttendance.data.checkOutAt) || undefined,
    }
    : { status: 'not_checked_in' };

  const searchQueries = operations
    ? [leadsQuery, cmsPagesQuery, clientsQuery, ticketsQuery, tasksQuery]
    : client ? [clientsQuery, ticketsQuery] : canSearchCms ? [cmsPagesQuery] : [];
  const relevantQueries = searchQueries as Array<{ isLoading: boolean; isError: boolean; refetch: () => unknown }>;
  const retry = () => relevantQueries.forEach((query) => void query.refetch());

  return {
    searchItems,
    notifications,
    isLoading: relevantQueries.some((query) => query.isLoading),
    error: relevantQueries.some((query) => query.isError) ? 'Workspace results could not be loaded.' : null,
    retry,
    attendance,
    attendanceBusy: create.isPending || update.isPending,
    attendanceError: attendanceError || (attendanceQuery.isError ? 'Attendance could not be loaded.' : ''),
    checkIn,
    checkOut,
    showAttendance: employee,
  };
}
