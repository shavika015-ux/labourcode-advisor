import { and, eq, gt } from "drizzle-orm";
import { appUsersTable, authRecordsTable, db } from "@workspace/db";
import type { Request, RequestHandler } from "express";
import * as store from "./authStore";

export type AppRole =
  | "super_admin"
  | "manager"
  | "executive"
  | "content_editor"
  | "client_user"
  | "unassigned";

export type AdminModule =
  | "dashboard"
  | "leads"
  | "agreement"
  | "client"
  | "ticket"
  | "task"
  | "time_entry"
  | "cms"
  | "users"
  | "audit";

export type AccessLevel = "none" | "own" | "view" | "full";

export interface AppActor {
  userId: string;
  role: AppRole;
  assignedClientIds: string[];
}

const roleAliases: Record<string, AppRole> = {
  owner: "super_admin",
  admin: "super_admin",
  client: "client_user",
  super_admin: "super_admin",
  manager: "manager",
  executive: "executive",
  content_editor: "content_editor",
  client_user: "client_user",
};

const permissions: Record<AppRole, Partial<Record<AdminModule, AccessLevel>>> = {
  super_admin: {
    dashboard: "full",
    leads: "full",
    agreement: "full",
    client: "full",
    ticket: "full",
    task: "full",
    time_entry: "full",
    cms: "full",
    users: "full",
    audit: "full",
  },
  manager: {
    dashboard: "view",
    leads: "full",
    client: "full",
    ticket: "full",
    task: "full",
    time_entry: "full",
    cms: "view",
  },
  executive: {
    dashboard: "own",
    leads: "own",
    client: "own",
    ticket: "own",
    task: "own",
    time_entry: "own",
  },
  content_editor: {
    time_entry: "own",
    cms: "full",
  },
  client_user: {
    client: "own",
    ticket: "own",
  },
  unassigned: {},
};

export function roleFor(metadata: unknown): AppRole {
  const value = (metadata as Record<string, unknown>).role;
  return (typeof value === "string" ? roleAliases[value] : undefined) ?? "unassigned";
}

/** Team accounts count as signed in only after their second step (see routes/sign-in.ts). */
export async function loadActor(
  req: Request,
  _options: { allowUnverified?: boolean } = {},
): Promise<AppActor | null> {
  const token = req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1];
  if (!token) return null;
  const sessionKey = store.hash(token);
  const [session] = await db.select().from(authRecordsTable)
    .where(and(
      eq(authRecordsTable.kind, "session"),
      eq(authRecordsTable.key, sessionKey),
      gt(authRecordsTable.expiresAt, new Date()),
    )).limit(1);
  if (!session?.userId) return null;
  const [user] = await db.select().from(appUsersTable)
    .where(eq(appUsersTable.id, session.userId)).limit(1);
  if (!user || user.status !== "active" || !user.passwordHash) return null;
  const role = roleFor({ role: user.role });
  return {
    userId: user.id,
    role,
    assignedClientIds: user.assignedClientIds,
  };
}

export async function resolveStaffAssigneeId(value: string): Promise<string | null> {
  const needle = value.trim();
  if (!needle) return null;
  const [user] = await db.select().from(appUsersTable).where(
    needle.includes("@")
      ? eq(appUsersTable.email, needle.toLowerCase())
      : eq(appUsersTable.id, needle),
  ).limit(1);
  if (!user || user.status !== "active") return null;
  const role = roleAliases[user.role] ?? "unassigned";
  return ["super_admin", "manager", "executive", "content_editor"].includes(role)
    ? user.id
    : null;
}

export function getAccessLevel(role: AppRole, module: AdminModule): AccessLevel {
  return permissions[role][module] ?? "none";
}

export function requireModuleAccess(
  module: AdminModule,
  action: "read" | "write" = "read",
): RequestHandler {
  return async (req, res, next): Promise<void> => {
    try {
      const actor = await loadActor(req);
      if (!actor) {
        res.status(401).json({ error: "Sign in to continue." });
        return;
      }

      const level = getAccessLevel(actor.role, module);
      const allowed =
        level === "full" ||
        level === "own" ||
        (action === "read" && level === "view");

      if (!allowed) {
        res.status(403).json({ error: "You do not have permission to access this area." });
        return;
      }

      res.locals.actor = actor;
      res.locals.accessLevel = level;
      next();
    } catch (error) {
      req.log.error({ err: error }, "Could not verify app role");
      res.status(503).json({ error: "Access could not be verified right now." });
    }
  };
}

export function actorFromResponse(res: { locals: Record<string, unknown> }): AppActor {
  return res.locals.actor as AppActor;
}

export function accessLevelFromResponse(res: { locals: Record<string, unknown> }): AccessLevel {
  return res.locals.accessLevel as AccessLevel;
}

export function recordBelongsToActor(
  actor: AppActor,
  record: {
    id?: number;
    kind?: string;
    assignedTo: string | null;
    clientId: number | null;
  },
  module: AdminModule,
): boolean {
  const level = getAccessLevel(actor.role, module);
  if (level === "full" || level === "view") return true;
  if (level !== "own") return false;
  if (actor.role === "client_user") {
    if (record.kind === "client" && record.id !== undefined) {
      return actor.assignedClientIds.includes(String(record.id));
    }
    return record.clientId !== null && actor.assignedClientIds.includes(String(record.clientId));
  }
  return record.assignedTo === actor.userId;
}
