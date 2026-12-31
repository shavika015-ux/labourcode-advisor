import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, eq, inArray } from "drizzle-orm";
import {
  InviteAdminUserBody,
  InviteAdminUserResponse,
  ListAdminUsersResponse,
  UpdateAdminUserRoleBody,
  UpdateAdminUserRoleParams,
  UpdateAdminUserRoleResponse,
} from "@workspace/api-zod";
import { appUsersTable, db, portalRecordsTable } from "@workspace/db";
import { requireModuleAccess, actorFromResponse, type AppRole } from "../../lib/adminAccess";
import * as store from "../../lib/authStore";
import { writeAuditLog } from "../../lib/auditLog";
import { mailConfigured, previewMode, sendUserInvitation } from "../../lib/mailer";

const router: IRouter = Router();
const knownRoles = new Set<AppRole>([
  "super_admin",
  "manager",
  "executive",
  "content_editor",
  "client_user",
  "unassigned",
]);

async function clientIdsExist(values: string[]): Promise<boolean> {
  if (values.length === 0) return true;
  const ids = values.map(Number);
  if (ids.some((id) => !Number.isSafeInteger(id) || id < 1)) return false;
  const rows = await db
    .select({ id: portalRecordsTable.id })
    .from(portalRecordsTable)
    .where(and(
      eq(portalRecordsTable.kind, "client"),
      inArray(portalRecordsTable.id, ids),
    ));
  return rows.length === new Set(ids).size;
}

function mapUser(user: typeof appUsersTable.$inferSelect) {
  return {
    id: user.id,
    invitationId: user.status === "invited" ? `local_${user.id}` : null,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: knownRoles.has(user.role as AppRole) ? user.role : "unassigned",
    assignedClientIds: user.assignedClientIds,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    lastSignInAt: user.lastSignInAt?.toISOString() ?? null,
  };
}

router.get(
  "/admin/users",
  requireModuleAccess("users"),
  async (_req, res): Promise<void> => {
    const users = await db.select().from(appUsersTable).orderBy(appUsersTable.createdAt);
    res.json(ListAdminUsersResponse.parse(users.map(mapUser)));
  },
);

router.post(
  "/admin/users/invitations",
  requireModuleAccess("users", "write"),
  async (req, res): Promise<void> => {
    const parsed = InviteAdminUserBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check the invitation details." });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const assignedClientIds = parsed.data.assignedClientIds ?? [];
    if (parsed.data.role === "client_user" && assignedClientIds.length === 0) {
      res.status(400).json({ error: "Assign a client before inviting a client user." });
      return;
    }
    if (!(await clientIdsExist(assignedClientIds))) {
      res.status(400).json({ error: "One or more assigned client records do not exist." });
      return;
    }
    if (!mailConfigured && !previewMode) {
      res.status(503).json({ error: "Email is not configured, so the invitation cannot be delivered." });
      return;
    }
    const [existing] = await db.select().from(appUsersTable).where(eq(appUsersTable.email, email)).limit(1);
    if (existing && existing.status !== "invited") {
      res.status(409).json({ error: "An account already exists for this email." });
      return;
    }

    const token = store.randomToken();
    const expiresAt = store.inMinutes(60 * 72);
    const userId = existing?.id ?? randomUUID();
    const fields = {
      email,
      role: parsed.data.role,
      assignedClientIds,
      status: "invited",
      inviteTokenHash: store.hash(token),
      inviteExpiresAt: expiresAt,
      updatedAt: new Date(),
    };
    if (existing) {
      await db.update(appUsersTable).set(fields).where(eq(appUsersTable.id, existing.id));
    } else {
      await db.insert(appUsersTable).values({
        id: userId,
        ...fields,
        firstName: null,
        lastName: null,
        passwordHash: null,
      });
    }

    const appUrl = (process.env.APP_URL ||
      `https://${(process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN || "").split(",")[0]}`)
      .replace(/\/$/, "");
    const inviteUrl = `${appUrl}/sign-up?token=${encodeURIComponent(token)}`;
    await sendUserInvitation(email, inviteUrl);
    const actor = actorFromResponse(res);
    await writeAuditLog({
      actor,
      action: "invited",
      resourceType: "user",
      resourceId: userId,
      details: { role: parsed.data.role },
    });
    res.status(201).json(InviteAdminUserResponse.parse({
      message: previewMode ? `Invitation created. Local setup link: ${inviteUrl}` : "Invitation email sent.",
    }));
  },
);

router.patch(
  "/admin/users/:id/role",
  requireModuleAccess("users", "write"),
  async (req, res): Promise<void> => {
    const params = UpdateAdminUserRoleParams.safeParse(req.params);
    const parsed = UpdateAdminUserRoleBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({ error: "Invalid user update." });
      return;
    }
    const actor = actorFromResponse(res);
    const [target] = await db.select().from(appUsersTable)
      .where(eq(appUsersTable.id, params.data.id)).limit(1);
    if (!target) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    if (target.role === "super_admin" && parsed.data.role !== "super_admin") {
      const allAdmins = await db.select({ id: appUsersTable.id }).from(appUsersTable)
        .where(and(eq(appUsersTable.role, "super_admin"), eq(appUsersTable.status, "active")));
      if (allAdmins.length <= 1) {
        res.status(400).json({ error: "Assign another Super Admin before removing the last one." });
        return;
      }
    }
    const assignedClientIds = parsed.data.assignedClientIds ?? [];
    if (parsed.data.role === "client_user" && assignedClientIds.length === 0) {
      res.status(400).json({ error: "Assign at least one client to a client user." });
      return;
    }
    if (!(await clientIdsExist(assignedClientIds))) {
      res.status(400).json({ error: "One or more assigned client records do not exist." });
      return;
    }
    const [updated] = await db.update(appUsersTable).set({
      role: parsed.data.role,
      assignedClientIds,
      updatedAt: new Date(),
    }).where(eq(appUsersTable.id, target.id)).returning();
    await writeAuditLog({
      actor,
      action: "role_changed",
      resourceType: "user",
      resourceId: updated.id,
      details: { role: parsed.data.role },
    });
    res.json(UpdateAdminUserRoleResponse.parse(mapUser(updated)));
  },
);

/** Names of active team members for assignee lists and the dashboard. */
router.get("/admin/team", requireModuleAccess("dashboard"), async (_req, res): Promise<void> => {
  const users = await db.select().from(appUsersTable)
    .where(eq(appUsersTable.status, "active"));
  res.json(users
    .map((user) => ({
      id: user.id,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Team member",
      role: knownRoles.has(user.role as AppRole) ? user.role : "unassigned",
    }))
    .filter((user) => ["super_admin", "manager", "executive", "content_editor"].includes(user.role)));
});

export default router;
