import { Router, type IRouter } from "express";
import { clerkClient } from "@clerk/express";
import {
  InviteAdminUserBody,
  InviteAdminUserResponse,
  ListAdminUsersResponse,
  UpdateAdminUserRoleBody,
  UpdateAdminUserRoleParams,
  UpdateAdminUserRoleResponse,
} from "@workspace/api-zod";
import { and, eq, inArray } from "drizzle-orm";
import { db, portalRecordsTable } from "@workspace/db";
import { requireModuleAccess, actorFromResponse, type AppRole } from "../../lib/adminAccess";
import { writeAuditLog } from "../../lib/auditLog";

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

function roleForMetadata(metadata: Record<string, unknown>): AppRole {
  const value = metadata.role;
  if (value === "owner" || value === "admin") return "super_admin";
  if (value === "client") return "client_user";
  return typeof value === "string" && knownRoles.has(value as AppRole)
    ? (value as AppRole)
    : "unassigned";
}

function mapClerkUser(user: Awaited<ReturnType<typeof clerkClient.users.getUser>>) {
  const metadata = user.publicMetadata as Record<string, unknown>;
  const primaryEmail =
    user.primaryEmailAddress?.emailAddress ??
    user.emailAddresses[0]?.emailAddress ??
    "";
  const assignedClientIds = Array.isArray(metadata.assignedClientIds)
    ? metadata.assignedClientIds.filter((value): value is string => typeof value === "string")
    : [];
  return {
    id: user.id,
    invitationId: null,
    email: primaryEmail,
    firstName: user.firstName,
    lastName: user.lastName,
    role: roleForMetadata(metadata),
    assignedClientIds,
    status: user.banned ? "suspended" : "active",
    createdAt: new Date(user.createdAt).toISOString(),
    lastSignInAt: user.lastSignInAt ? new Date(user.lastSignInAt).toISOString() : null,
  };
}

router.get(
  "/admin/users",
  requireModuleAccess("users"),
  async (_req, res): Promise<void> => {
    const [users, invitations] = await Promise.all([
      clerkClient.users.getUserList({ limit: 100 }),
      clerkClient.invitations.getInvitationList({ limit: 100 }),
    ]);
    const activeInvitations = invitations.data
      .filter((invitation) => invitation.status === "pending")
      .map((invitation) => {
        const metadata = invitation.publicMetadata as Record<string, unknown>;
        const assignedClientIds = Array.isArray(metadata.assignedClientIds)
          ? metadata.assignedClientIds.filter((value): value is string => typeof value === "string")
          : [];
        return {
          id: `invite_${invitation.id}`,
          invitationId: invitation.id,
          email: invitation.emailAddress,
          firstName: null,
          lastName: null,
          role: roleForMetadata(metadata),
          assignedClientIds,
          status: "invited",
          createdAt: new Date(invitation.createdAt).toISOString(),
          lastSignInAt: null,
        };
      });
    const response = [
      ...users.data.map(mapClerkUser),
      ...activeInvitations,
    ];
    res.json(ListAdminUsersResponse.parse(response));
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
    const assignedClientIds = parsed.data.assignedClientIds ?? [];
    if (parsed.data.role === "client_user" && assignedClientIds.length === 0) {
      res.status(400).json({ error: "Assign a client before inviting a client user." });
      return;
    }
    if (!(await clientIdsExist(assignedClientIds))) {
      res.status(400).json({ error: "One or more assigned client records do not exist." });
      return;
    }
    const invitation = await clerkClient.invitations.createInvitation({
      emailAddress: parsed.data.email,
      publicMetadata: {
        role: parsed.data.role,
        assignedClientIds,
      },
      notify: true,
    });
    const actor = actorFromResponse(res);
    await writeAuditLog({
      actor,
      action: "invited",
      resourceType: "user",
      resourceId: invitation.id,
      details: { role: parsed.data.role },
    });
    res.status(201).json(
      InviteAdminUserResponse.parse({ message: "Invitation email sent." }),
    );
  },
);

router.patch(
  "/admin/users/:id/role",
  requireModuleAccess("users", "write"),
  async (req, res): Promise<void> => {
    const params = UpdateAdminUserRoleParams.safeParse(req.params);
    const parsed = UpdateAdminUserRoleBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({ error: "Invalid role update." });
      return;
    }
    const actor = actorFromResponse(res);
    const target = await clerkClient.users.getUser(params.data.id);
    const targetRole = roleForMetadata(target.publicMetadata as Record<string, unknown>);
    if (targetRole === "super_admin" && parsed.data.role !== "super_admin") {
      const allUsers = await clerkClient.users.getUserList({ limit: 100 });
      const activeAdmins = allUsers.data.filter(
        (user) => !user.banned &&
          roleForMetadata(user.publicMetadata as Record<string, unknown>) === "super_admin",
      );
      if (activeAdmins.length <= 1) {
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

    await clerkClient.users.updateUserMetadata(params.data.id, {
      publicMetadata: {
        role: parsed.data.role,
        assignedClientIds,
      },
    });
    const updated = await clerkClient.users.getUser(params.data.id);
    await writeAuditLog({
      actor,
      action: "role_changed",
      resourceType: "user",
      resourceId: updated.id,
      details: { role: parsed.data.role },
    });
    res.json(UpdateAdminUserRoleResponse.parse(mapClerkUser(updated)));
  },
);

/** Names of team members, for assignee lists and the dashboard. No client accounts. */
router.get("/admin/team", requireModuleAccess("dashboard"), async (_req, res): Promise<void> => {
  const { data } = await clerkClient.users.getUserList({ limit: 100 });
  res.json(data
    .filter((user) => !user.banned)
    .map((user) => ({
      id: user.id,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.primaryEmailAddress?.emailAddress || "Team member",
      role: roleForMetadata(user.publicMetadata as Record<string, unknown>),
    }))
    .filter((user) => ["super_admin", "manager", "executive", "content_editor"].includes(user.role)));
});

export default router;
