import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq, ilike, type SQL } from "drizzle-orm";
import {
  CreateAdminRecordBody,
  CreateAdminRecordResponse,
  DeleteAdminRecordParams,
  ListAdminRecordsQueryParams,
  ListAdminRecordsResponse,
  UpdateAdminRecordBody,
  UpdateAdminRecordParams,
  UpdateAdminRecordResponse,
} from "@workspace/api-zod";
import { appUsersTable, db, portalRecordsTable } from "@workspace/db";
import {
  getAccessLevel,
  loadActor,
  recordBelongsToActor,
  resolveStaffAssigneeId,
  type AdminModule,
  type AppActor,
} from "../../lib/adminAccess";
import { writeAuditLog } from "../../lib/auditLog";
import { toClientView } from "../../lib/clientView";

const router: IRouter = Router();

const kindToModule: Record<string, AdminModule> = {
  agreement: "agreement",
  client: "client",
  ticket: "ticket",
  task: "task",
  time_entry: "time_entry",
  attendance: "time_entry",
  leave_request: "time_entry",
  attendance_correction: "time_entry",
  service_page: "cms",
  insight: "cms",
  redirect: "cms",
  email_template: "cms",
};

function parseKind(kind: unknown): AdminModule | null {
  if (typeof kind !== "string") return null;
  return kindToModule[kind] ?? null;
}

async function authorize(
  req: Request,
  res: Response,
  module: AdminModule,
  action: "read" | "write",
): Promise<AppActor | null> {
  const actor = await loadActor(req);
  if (!actor) {
    res.status(401).json({ error: "Sign in to continue." });
    return null;
  }
  const level = getAccessLevel(actor.role, module);
  if (level === "none" || (action === "write" && level === "view")) {
    res.status(403).json({ error: "You do not have permission to change this record." });
    return null;
  }
  res.locals.accessLevel = level;
  return actor;
}

const allowedStatuses: Record<string, Set<string>> = {
  agreement: new Set(["awaiting", "pending", "signed", "approved", "active", "expired", "cancelled"]),
  client: new Set(["active", "prospect", "inactive"]),
  ticket: new Set(["open", "in_progress", "waiting_on_client", "resolved", "closed"]),
  task: new Set(["todo", "in_progress", "done", "cancelled"]),
  time_entry: new Set(["checked_in", "draft", "submitted", "approved", "rejected"]),
  attendance: new Set(["checked_in", "checked_out", "regularisation_pending", "approved", "declined"]),
  leave_request: new Set(["pending", "approved", "declined", "cancelled"]),
  attendance_correction: new Set(["pending", "approved", "declined", "cancelled"]),
  service_page: new Set(["draft", "published", "scheduled"]),
  insight: new Set(["draft", "published", "scheduled"]),
  redirect: new Set(["active", "disabled"]),
  email_template: new Set(["draft", "active", "disabled"]),
};

/** Hours, attendance and leave are decided by a manager, never by the person who filed them. */
const approvalKinds = new Set(["time_entry", "attendance", "leave_request", "attendance_correction"]);
const decidedStatuses = new Set(["approved", "declined", "rejected"]);

function isSelfDecision(kind: string, level: string, ...statuses: (string | undefined)[]) {
  return level === "own" && approvalKinds.has(kind) && statuses.some((status) => status !== undefined && decidedStatuses.has(status));
}

function isStatusAllowed(kind: string, status: string) {
  return allowedStatuses[kind]?.has(status) ?? false;
}

function defaultStatus(kind: string): string {
  switch (kind) {
    case "agreement": return "awaiting";
    case "client": return "active";
    case "ticket": return "open";
    case "task": return "todo";
    case "time_entry": return "submitted";
    case "attendance": return "checked_in";
    case "leave_request":
    case "attendance_correction": return "pending";
    case "service_page":
    case "insight":
    case "email_template": return "draft";
    case "redirect": return "active";
    default: return "open";
  }
}

router.get("/admin/records", async (req, res): Promise<void> => {
  const query = ListAdminRecordsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid record filters." });
    return;
  }
  const module = parseKind(query.data.kind);
  if (!module) {
    res.status(400).json({ error: "This record type is not supported." });
    return;
  }
  const actor = await authorize(req, res, module, "read");
  if (!actor) return;

  const conditions: SQL[] = [eq(portalRecordsTable.kind, query.data.kind)];
  if (query.data.status) conditions.push(eq(portalRecordsTable.status, query.data.status));
  if (query.data.search) {
    conditions.push(ilike(portalRecordsTable.title, `%${query.data.search.trim()}%`));
  }

  const rows = await db
    .select()
    .from(portalRecordsTable)
    .where(and(...conditions))
    .orderBy(desc(portalRecordsTable.updatedAt));
  const visible = rows.filter((record) => recordBelongsToActor(actor, record, module));
  res.json(ListAdminRecordsResponse.parse(
    actor.role === "client_user" ? visible.map(toClientView) : visible,
  ));
});

router.post("/admin/records", async (req, res): Promise<void> => {
  const parsed = CreateAdminRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the record details." });
    return;
  }
  const module = parseKind(parsed.data.kind);
  if (!module) {
    res.status(400).json({ error: "This record type is not supported." });
    return;
  }
  const actor = await authorize(req, res, module, "write");
  if (!actor) return;
  if (parsed.data.kind === "email_template" && actor.role !== "super_admin") {
    res.status(403).json({ error: "Only a Super Admin can change email templates." });
    return;
  }
  if (actor.role === "client_user" && parsed.data.kind !== "ticket") {
    res.status(403).json({ error: "Client users can only create support tickets." });
    return;
  }
  const status = parsed.data.status ?? defaultStatus(parsed.data.kind);
  if (!isStatusAllowed(parsed.data.kind, status)) {
    res.status(400).json({ error: "The selected status is not valid for this record type." });
    return;
  }
  if (isSelfDecision(parsed.data.kind, getAccessLevel(actor.role, module), status)) {
    res.status(403).json({ error: "Your manager approves these records." });
    return;
  }
  const requestedClientId = parsed.data.clientId ?? null;
  if (actor.role === "client_user") {
    if (status !== "open") {
      res.status(400).json({ error: "New client tickets must start as open." });
      return;
    }
    if (
      requestedClientId === null ||
      !actor.assignedClientIds.includes(String(requestedClientId))
    ) {
      res.status(403).json({ error: "You can only create tickets for your own client account." });
      return;
    }
  }
  const level = getAccessLevel(actor.role, module);
  let assignedTo: string | null = null;
  if (actor.role === "client_user") {
    assignedTo = null;
  } else if (level === "own") {
    assignedTo = actor.userId;
  } else if (parsed.data.assignedTo?.trim()) {
    assignedTo = await resolveStaffAssigneeId(parsed.data.assignedTo);
    if (!assignedTo) {
      res.status(400).json({ error: "Choose an active staff account for this assignment." });
      return;
    }
  }
  const [record] = await db
    .insert(portalRecordsTable)
    .values({
      kind: parsed.data.kind,
      title: parsed.data.title.trim(),
      status,
      data: actor.role === "client_user"
        ? {
            message: String(parsed.data.data.message ?? "").slice(0, 5000),
            category: String(parsed.data.data.category ?? "Other").slice(0, 80),
            priority: String(parsed.data.data.priority ?? "normal").slice(0, 40),
            openedBy: await db.select().from(appUsersTable).where(eq(appUsersTable.id, actor.userId)).limit(1)
              .then(([user]) => [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Client"),
          }
        : parsed.data.data,
      assignedTo,
      clientId: requestedClientId,
      createdBy: actor.userId,
    })
    .returning();

  await writeAuditLog({
    actor,
    action: "created",
    resourceType: parsed.data.kind,
    resourceId: record.id,
    details: { changedFields: ["title", "status", "data", "assignedTo", "clientId"] },
  });
  res.status(201).json(CreateAdminRecordResponse.parse(
    actor.role === "client_user" ? toClientView(record) : record,
  ));
});

router.patch("/admin/records/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminRecordParams.safeParse(req.params);
  const parsed = UpdateAdminRecordBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid record update." });
    return;
  }

  const [existing] = await db
    .select()
    .from(portalRecordsTable)
    .where(eq(portalRecordsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Record not found." });
    return;
  }
  const module = parseKind(existing.kind);
  if (!module) {
    res.status(403).json({ error: "This record type is not supported." });
    return;
  }
  const actor = await authorize(req, res, module, "write");
  if (!actor) return;
  if (existing.kind === "email_template" && actor.role !== "super_admin") {
    res.status(403).json({ error: "Only a Super Admin can change email templates." });
    return;
  }
  if (!recordBelongsToActor(actor, existing, module)) {
    res.status(403).json({ error: "You can only update records assigned to you." });
    return;
  }
  if (actor.role === "client_user") {
    res.status(403).json({ error: "Client ticket updates are not available in this workspace." });
    return;
  }
  if (parsed.data.status && !isStatusAllowed(existing.kind, parsed.data.status)) {
    res.status(400).json({ error: "The selected status is not valid for this record type." });
    return;
  }

  const level = getAccessLevel(actor.role, module);
  // A rejected timesheet entry can be corrected and sent again; other decisions are final.
  const current = existing.kind === "time_entry" && existing.status === "rejected" ? undefined : existing.status;
  if (isSelfDecision(existing.kind, level, current, parsed.data.status)) {
    res.status(403).json({ error: "Your manager approves these records." });
    return;
  }
  let assignedTo = parsed.data.assignedTo;
  if (parsed.data.assignedTo !== undefined) {
    if (level === "own") {
      assignedTo = actor.userId;
    } else if (parsed.data.assignedTo?.trim()) {
      assignedTo = await resolveStaffAssigneeId(parsed.data.assignedTo);
      if (!assignedTo) {
        res.status(400).json({ error: "Choose an active staff account for this assignment." });
        return;
      }
    } else {
      assignedTo = null;
    }
  }
  const [record] = await db
    .update(portalRecordsTable)
    .set({
      ...parsed.data,
      ...(parsed.data.assignedTo !== undefined ? { assignedTo } : {}),
      ...(parsed.data.data !== undefined
        ? { data: { ...existing.data, ...parsed.data.data } }
        : {}),
      title: parsed.data.title?.trim() ?? existing.title,
      updatedAt: new Date(),
    })
    .where(eq(portalRecordsTable.id, params.data.id))
    .returning();

  await writeAuditLog({
    actor,
    action: "updated",
    resourceType: existing.kind,
    resourceId: record.id,
    details: { changedFields: Object.keys(parsed.data) },
  });
  res.json(UpdateAdminRecordResponse.parse(record));
});

router.delete("/admin/records/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid record identifier." });
    return;
  }
  const [existing] = await db
    .select()
    .from(portalRecordsTable)
    .where(eq(portalRecordsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Record not found." });
    return;
  }
  const module = parseKind(existing.kind);
  if (!module) {
    res.status(403).json({ error: "This record type is not supported." });
    return;
  }
  const actor = await authorize(req, res, module, "write");
  if (!actor) return;
  if (existing.kind === "email_template" && actor.role !== "super_admin") {
    res.status(403).json({ error: "Only a Super Admin can change email templates." });
    return;
  }
  if (getAccessLevel(actor.role, module) !== "full") {
    res.status(403).json({ error: "Only users with full access can delete records." });
    return;
  }

  await db.delete(portalRecordsTable).where(eq(portalRecordsTable.id, params.data.id));
  await writeAuditLog({
    actor,
    action: "deleted",
    resourceType: existing.kind,
    resourceId: existing.id,
    details: { title: existing.title },
  });
  res.status(204).end();
});

export default router;
