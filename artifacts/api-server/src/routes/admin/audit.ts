import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  ListAdminAuditLogQueryParams,
  ListAdminAuditLogResponse,
} from "@workspace/api-zod";
import { db, auditLogTable } from "@workspace/db";
import { requireModuleAccess } from "../../lib/adminAccess";

const router: IRouter = Router();

router.get(
  "/admin/audit-log",
  requireModuleAccess("audit"),
  async (req, res): Promise<void> => {
    const query = ListAdminAuditLogQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid audit filters." });
      return;
    }
    const rows = await db
      .select()
      .from(auditLogTable)
      .where(query.data.resourceType
        ? eq(auditLogTable.resourceType, query.data.resourceType)
        : undefined)
      .orderBy(desc(auditLogTable.createdAt))
      .limit(query.data.limit ?? 100);
    res.json(ListAdminAuditLogResponse.parse(rows));
  },
);

export default router;
