import { createHash } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { auditLogTable, db } from "@workspace/db";
import { loadActor } from "../lib/adminAccess";
import { writeAuditLog } from "../lib/auditLog";

const router: IRouter = Router();

router.post("/auth/session-audit", async (req, res): Promise<void> => {
  const { sessionId } = getAuth(req);
  const actor = await loadActor(req, { allowUnverified: true });
  if (!actor || !sessionId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const sessionKey = createHash("sha256").update(sessionId).digest("hex");
  const [existing] = await db
    .select({ id: auditLogTable.id })
    .from(auditLogTable)
    .where(
      and(
        eq(auditLogTable.actorUserId, actor.userId),
        eq(auditLogTable.action, "signed_in"),
        eq(auditLogTable.resourceType, "auth_session"),
        eq(auditLogTable.resourceId, sessionKey),
      ),
    )
    .limit(1);

  if (!existing) {
    await writeAuditLog({
      actor,
      action: "signed_in",
      resourceType: "auth_session",
      resourceId: sessionKey,
      details: { recordedAt: new Date().toISOString() },
    });
  }
  res.status(204).end();
});

export default router;
