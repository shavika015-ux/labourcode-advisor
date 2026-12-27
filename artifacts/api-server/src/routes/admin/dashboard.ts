import { Router, type IRouter } from "express";
import { desc, inArray } from "drizzle-orm";
import { clerkClient } from "@clerk/express";
import {
  GetAdminDashboardResponse,
  type AdminRecord,
} from "@workspace/api-zod";
import { db, enquiriesTable, portalRecordsTable } from "@workspace/db";
import {
  actorFromResponse,
  getAccessLevel,
  requireModuleAccess,
  recordBelongsToActor,
} from "../../lib/adminAccess";

const router: IRouter = Router();

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

router.get(
  "/admin/dashboard",
  requireModuleAccess("dashboard"),
  async (req, res): Promise<void> => {
    const actor = actorFromResponse(res);
    const leadLevel = getAccessLevel(actor.role, "leads");
    const recordKinds = ["ticket", "task", "time_entry"] as const;
    const [leads, records, clerkUsers] = await Promise.all([
      db.select().from(enquiriesTable).orderBy(desc(enquiriesTable.createdAt)),
      db
        .select()
        .from(portalRecordsTable)
        .where(inArray(portalRecordsTable.kind, [...recordKinds])),
      clerkClient.users.getUserList({ limit: 100 }),
    ]);

    const visibleLeads =
      leadLevel === "own"
        ? leads.filter((lead) => lead.assignedTo === actor.userId)
        : leads;
    const activeLeads = visibleLeads.filter(
      (lead) => !["won", "lost"].includes(lead.leadStage),
    );
    const visibleRecords = records.filter((record) => {
      const module =
        record.kind === "ticket"
          ? "ticket"
          : record.kind === "task"
            ? "task"
            : "time_entry";
      return recordBelongsToActor(actor, record, module);
    });

    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    const dayFromMonday = (weekStart.getDay() + 6) % 7;
    weekStart.setDate(weekStart.getDate() - dayFromMonday);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const tickets = visibleRecords.filter((record) => record.kind === "ticket");
    const openTickets = tickets
      .filter((ticket) => !["resolved", "closed"].includes(ticket.status))
      .slice(0, 6) as AdminRecord[];
    const tasks = visibleRecords.filter((record) => record.kind === "task");
    const dueTasks = tasks
      .filter((task) => {
        const dueDate = parseDate(task.data.dueAt ?? task.data.dueDate);
        return (
          !["done", "completed", "cancelled"].includes(task.status) &&
          dueDate !== null &&
          dueDate < weekEnd
        );
      })
      .sort((a, b) => {
        const aDate = parseDate(a.data.dueAt ?? a.data.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const bDate = parseDate(b.data.dueAt ?? b.data.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return aDate - bDate;
      });
    const timeEntries = visibleRecords.filter((record) => {
      if (record.kind !== "time_entry") return false;
      const date = parseDate(record.data.date);
      return date !== null && date >= weekStart && date < weekEnd;
    });
    const totalHours = timeEntries.reduce((sum, entry) => {
      const hours = Number(entry.data.durationHours);
      return Number.isFinite(hours) && hours > 0 ? sum + hours : sum;
    }, 0);
    const billableHours = timeEntries.reduce((sum, entry) => {
      const hours = Number(entry.data.durationHours);
      return entry.data.billable === true && Number.isFinite(hours) && hours > 0
        ? sum + hours
        : sum;
    }, 0);
    const presentUserIds = new Set(
      visibleRecords
        .filter((entry) => entry.kind === "time_entry" && entry.status === "checked_in")
        .map((entry) => entry.assignedTo)
        .filter((id): id is string => Boolean(id)),
    );
    const staffRoles = new Set(["owner", "admin", "super_admin", "manager", "executive", "content_editor"]);
    const staff = clerkUsers.data.filter((user) => {
      const role = (user.publicMetadata as Record<string, unknown>).role;
      return typeof role === "string" && staffRoles.has(role);
    });
    const sourceCounts = new Map<string, number>();
    for (const lead of visibleLeads) {
      sourceCounts.set(lead.type, (sourceCounts.get(lead.type) ?? 0) + 1);
    }
    const daysAgo = new Date(now);
    daysAgo.setHours(0, 0, 0, 0);
    const dueTasksThisWeek = dueTasks.filter((task) => {
      const dueDate = parseDate(task.data.dueAt ?? task.data.dueDate);
      return dueDate !== null && dueDate >= daysAgo;
    });
    const overdueTasks = dueTasks.filter((task) => {
      const dueDate = parseDate(task.data.dueAt ?? task.data.dueDate);
      return dueDate !== null && dueDate < daysAgo;
    });

    const response = {
      metrics: {
        leads: activeLeads.length,
        openTickets: tickets.filter((ticket) => !["resolved", "closed"].includes(ticket.status)).length,
        tasksDue: dueTasksThisWeek.length,
        tasksOverdue: overdueTasks.length,
        staffPresent: presentUserIds.size,
        staffTotal: staff.length,
        hoursThisWeek: Number(totalHours.toFixed(2)),
        billablePercent: totalHours === 0 ? 0 : Number(((billableHours / totalHours) * 100).toFixed(1)),
      },
      leadSources: [...sourceCounts.entries()].map(([label, count]) => ({ label, count })),
      openTickets,
      tasksDue: dueTasks.slice(0, 6) as AdminRecord[],
    };

    res.json(GetAdminDashboardResponse.parse(response));
  },
);

export default router;
