import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import {
  CreateAdminLeadBody,
  CreateAdminLeadResponse,
  ListAdminLeadsQueryParams,
  ListAdminLeadsResponse,
  UpdateAdminLeadBody,
  UpdateAdminLeadParams,
  UpdateAdminLeadResponse,
} from "@workspace/api-zod";
import { appUsersTable, db, enquiriesTable } from "@workspace/db";
import {
  actorFromResponse,
  getAccessLevel,
  requireModuleAccess,
  resolveStaffAssigneeId,
} from "../../lib/adminAccess";
import { writeAuditLog } from "../../lib/auditLog";

const router: IRouter = Router();

router.get(
  "/admin/leads",
  requireModuleAccess("leads"),
  async (req, res): Promise<void> => {
    const query = ListAdminLeadsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid lead filters." });
      return;
    }

    const actor = actorFromResponse(res);
    const accessLevel = getAccessLevel(actor.role, "leads");
    const conditions = [];
    if (query.data.stage) conditions.push(eq(enquiriesTable.leadStage, query.data.stage));
    if (accessLevel === "own") conditions.push(eq(enquiriesTable.assignedTo, actor.userId));
    if (query.data.search) {
      const term = `%${query.data.search.trim()}%`;
      conditions.push(
        or(
          ilike(enquiriesTable.email, term),
          ilike(enquiriesTable.name, term),
          ilike(enquiriesTable.company, term),
          ilike(enquiriesTable.service, term),
        )!,
      );
    }

    const rows = await db
      .select()
      .from(enquiriesTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(enquiriesTable.createdAt));
    res.json(ListAdminLeadsResponse.parse(rows));
  },
);

router.post(
  "/admin/leads",
  requireModuleAccess("leads", "write"),
  async (req, res): Promise<void> => {
    const parsed = CreateAdminLeadBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check the lead details." });
      return;
    }

    const actor = actorFromResponse(res);
    const accessLevel = getAccessLevel(actor.role, "leads");
    let assignedTo: string | null = null;
    if (accessLevel === "own") {
      assignedTo = actor.userId;
    } else if (parsed.data.assignedTo?.trim()) {
      assignedTo = await resolveStaffAssigneeId(parsed.data.assignedTo);
      if (!assignedTo) {
        res.status(400).json({ error: "Choose an active staff account for this assignment." });
        return;
      }
    }
    const [lead] = await db
      .insert(enquiriesTable)
      .values({
        ...parsed.data,
        leadStage: parsed.data.leadStage ?? "new",
        assignedTo,
        followUpAt: parsed.data.followUpAt ?? null,
      })
      .returning();

    await writeAuditLog({
      actor,
      action: "created",
      resourceType: "lead",
      resourceId: lead.id,
      details: { type: lead.type },
    });
    res.status(201).json(CreateAdminLeadResponse.parse(lead));
  },
);

router.patch(
  "/admin/leads/:id",
  requireModuleAccess("leads", "write"),
  async (req, res): Promise<void> => {
    const params = UpdateAdminLeadParams.safeParse(req.params);
    const parsed = UpdateAdminLeadBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({ error: "Invalid lead update." });
      return;
    }

    const actor = actorFromResponse(res);
    const accessLevel = getAccessLevel(actor.role, "leads");
    const [existing] = await db
      .select()
      .from(enquiriesTable)
      .where(eq(enquiriesTable.id, params.data.id));
    if (!existing) {
      res.status(404).json({ error: "Lead not found." });
      return;
    }
    if (accessLevel === "own" && existing.assignedTo !== actor.userId) {
      res.status(403).json({ error: "You can only update leads assigned to you." });
      return;
    }

    const update = { ...parsed.data, updatedAt: new Date() };
    if (accessLevel === "own") {
      update.assignedTo = actor.userId;
    } else if (parsed.data.assignedTo !== undefined) {
      if (parsed.data.assignedTo?.trim()) {
        const assignedTo = await resolveStaffAssigneeId(parsed.data.assignedTo);
        if (!assignedTo) {
          res.status(400).json({ error: "Choose an active staff account for this assignment." });
          return;
        }
        update.assignedTo = assignedTo;
      } else {
        update.assignedTo = null;
      }
    }
    const [lead] = await db
      .update(enquiriesTable)
      .set(update)
      .where(eq(enquiriesTable.id, params.data.id))
      .returning();

    await writeAuditLog({
      actor,
      action: "updated",
      resourceType: "lead",
      resourceId: lead.id,
      details: { changedFields: Object.keys(parsed.data) },
    });
    res.json(UpdateAdminLeadResponse.parse(lead));
  },
);

router.get("/admin/leads/activity", requireModuleAccess("leads"), async (_req, res): Promise<void> => {
  const actor = actorFromResponse(res);
  const rows = await db
    .select({ id: enquiriesTable.id, activity: enquiriesTable.activity })
    .from(enquiriesTable)
    .where(getAccessLevel(actor.role, "leads") === "own" ? eq(enquiriesTable.assignedTo, actor.userId) : undefined);
  res.json(rows);
});

router.post("/admin/leads/:id/notes", requireModuleAccess("leads", "write"), async (req, res): Promise<void> => {
  const actor = actorFromResponse(res);
  const body = typeof req.body?.body === "string" ? req.body.body.trim().slice(0, 2000) : "";
  const [lead] = await db.select().from(enquiriesTable).where(eq(enquiriesTable.id, Number(req.params.id) || 0));
  if (!body || !lead || (getAccessLevel(actor.role, "leads") === "own" && lead.assignedTo !== actor.userId)) {
    res.status(400).json({ error: "The note could not be added." });
    return;
  }
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.id, actor.userId)).limit(1);
  const author = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Team";
  await db.update(enquiriesTable)
    .set({ activity: [...lead.activity, { body, author, createdAt: new Date().toISOString() }] })
    .where(eq(enquiriesTable.id, lead.id));
  await writeAuditLog({ actor, action: "note_added", resourceType: "lead", resourceId: lead.id, details: {} });
  res.status(204).end();
});

export default router;
