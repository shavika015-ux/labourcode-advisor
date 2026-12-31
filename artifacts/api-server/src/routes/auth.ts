import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { auditLogTable, db } from "@workspace/db";
import { loadActor } from "../lib/adminAccess";
import * as store from "../lib/authStore";
import { writeAuditLog } from "../lib/auditLog";

const router: IRouter = Router();

router.post("/auth/session-audit", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  const token = req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1];
  if (!actor || !token) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const sessionKey = store.hash(token);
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
