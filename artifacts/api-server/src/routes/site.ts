import { db, portalRecordsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { loadActor } from "../lib/adminAccess";
import { writeAuditLog } from "../lib/auditLog";

/** Look and contact details of the website, edited by the owner. */
const router: IRouter = Router();
const KIND = "site_settings";

const hex = (value: unknown) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const oneOf = (value: unknown, list: string[]) => typeof value === "string" && list.includes(value);
const phone = (value: unknown) => typeof value === "string" && /^\+[\d ()-]{7,24}$/.test(value) && /^\d{8,15}$/.test(value.replace(/\D/g, ""));
// Raster data only; the browser converts every upload to PNG.
const logo = (value: unknown) => value === "" || (typeof value === "string" && value.length <= 120_000 && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(value));

const checks: Record<string, (value: unknown) => boolean> = {
  palette: (v) => oneOf(v, ["classic", "emerald", "royal", "maroon", "teal", "graphite", "custom"]),
  primary: hex,
  accent: hex,
  font: (v) => oneOf(v, ["default", "inter", "poppins", "manrope", "dmsans", "lora"]),
  width: (v) => oneOf(v, ["standard", "full", "half"]),
  mode: (v) => oneOf(v, ["light", "dark", "auto"]),
  logo,
  logoDark: logo,
  phone,
  whatsapp: phone,
};

async function current() {
  const [row] = await db.select().from(portalRecordsTable).where(eq(portalRecordsTable.kind, KIND)).limit(1);
  return row;
}

router.get("/cms/public/site", async (_req, res): Promise<void> => {
  res.json((await current())?.data ?? {});
});

router.put("/admin/site", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  if (!actor) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  if (actor.role !== "super_admin") {
    res.status(403).json({ error: "Only the owner can change the website appearance." });
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  const invalid = Object.keys(checks).find((key) => !checks[key](body[key]));
  if (invalid) {
    res.status(400).json({ error: `Please check the ${invalid} setting.` });
    return;
  }
  const data = Object.fromEntries(Object.keys(checks).map((key) => [key, body[key]]));
  const existing = await current();
  if (existing) {
    await db.update(portalRecordsTable).set({ data, updatedAt: new Date() }).where(eq(portalRecordsTable.id, existing.id));
  } else {
    await db.insert(portalRecordsTable).values({ kind: KIND, title: "Website appearance", status: "active", data, createdBy: actor.userId });
  }
  await writeAuditLog({ actor, action: "updated", resourceType: KIND, details: { changedFields: Object.keys(checks).filter((key) => existing?.data[key] !== data[key]) } });
  res.json(data);
});

export default router;
