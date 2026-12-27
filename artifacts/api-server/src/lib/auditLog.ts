import { auditLogTable } from "@workspace/db";
import { db } from "@workspace/db";
import type { AppActor } from "./adminAccess";

export async function writeAuditLog(input: {
  actor: AppActor;
  action: string;
  resourceType: string;
  resourceId?: string | number | null;
  details?: Record<string, unknown>;
}) {
  await db.insert(auditLogTable).values({
    actorUserId: input.actor.userId,
    actorRole: input.actor.role,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId == null ? null : String(input.resourceId),
    details: input.details ?? {},
  });
}
