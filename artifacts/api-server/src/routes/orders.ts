import { Router, type IRouter, type Request, type Response } from "express";
import { clerkClient } from "@clerk/express";
import { and, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { authRecordsTable, db, portalRecordsTable as records, type PortalRecord } from "@workspace/db";
import { getAccessLevel, loadActor, roleFor } from "../lib/adminAccess";
import * as store from "../lib/authStore";
import { mailConfigured, previewMode, sendAgreementEmail, sendSetPasswordEmail, sendTransferEmail, type Mail } from "../lib/mailer";
import { ObjectAccessGroupType, ObjectPermission } from "../lib/objectAcl";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { writeAuditLog } from "../lib/auditLog";

const router: IRouter = Router();
const storage = new ObjectStorageService();

/** Tier prices in rupees, in the order packages are listed on the website. */
const PRICES = [3500, 4500, 6500];
const GST_RATE = 0.18;
const MAX_COPY = 10 * 1024 * 1024;
const COPY_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const NO_MAIL = "Online orders are not open yet. Please contact our team.";

const text = (value: unknown, max = 160) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

function appUrl(): string {
  const domain = (process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN || "").split(",")[0];
  return (process.env.APP_URL || `https://${domain}`).replace(/\/$/, "");
}

/** Preview has no mail account, so the message and its link are shown on screen instead. */
const preview = (mail: Mail, link?: string) =>
  previewMode ? { preview: { ...mail, link: link?.slice(appUrl().length) } } : {};

function summary(order: PortalRecord) {
  const d = order.data as Record<string, string | number>;
  return {
    orderNo: d.orderNo, service: d.service, packageName: d.packageName, forWho: d.forWho,
    company: d.company, name: d.name, designation: d.designation, email: d.email,
    price: d.price, gst: d.gst, total: d.total, date: order.createdAt.toISOString(),
    status: order.status, approvedBy: d.approvedBy, approvedDesignation: d.approvedDesignation,
  };
}

async function issueAgreementLink(order: PortalRecord) {
  const token = store.randomToken();
  await store.revokeForUser("agreement", `order:${order.id}`);
  await store.put({ kind: "agreement", key: store.hash(token), userId: `order:${order.id}`, data: { id: order.id }, expiresAt: store.inMinutes(60 * 24 * 7) });
  return `${appUrl()}/agreement/${token}`;
}

async function sendAgreement(order: PortalRecord) {
  const d = order.data as Record<string, string>;
  const link = await issueAgreementLink(order);
  const mail = await sendAgreementEmail(d.email, d.name, d.service, d.orderNo, link);
  return preview(mail, link);
}

async function sendPassword(order: PortalRecord, userId: string, agreementLink: string) {
  const d = order.data as Record<string, string>;
  const token = store.randomToken();
  await store.revokeForUser("reset", userId);
  await store.put({ kind: "reset", key: store.hash(token), userId, data: { email: d.email, setup: true }, expiresAt: store.inMinutes(60 * 24) });
  const link = `${appUrl()}/reset-password?token=${token}`;
  return preview(await sendSetPasswordEmail(d.email, d.name, link, agreementLink), link);
}

/** One message of each kind per address per minute. */
async function throttled(key: string, res: Response): Promise<boolean> {
  if (await store.get("order-sent", key)) {
    res.status(429).json({ error: "Please wait a minute before asking again." });
    return true;
  }
  await store.put({ kind: "order-sent", key, expiresAt: store.inMinutes(1) });
  return false;
}

router.post("/orders", async (req, res): Promise<void> => {
  const body = req.body ?? {};
  const fields = {
    service: text(body.service), packageName: text(body.packageName, 60), forWho: text(body.forWho, 100),
    company: text(body.company), gstin: text(body.gstin, 15).toUpperCase(), name: text(body.name, 100),
    designation: text(body.designation, 100), email: text(body.email, 200).toLowerCase(), phone: text(body.phone, 30),
  };
  const price = PRICES[Number(body.tier)];
  const method = body.method === "bank" ? "bank" : body.method === "online" ? "online" : null;
  if (!price || !method || body.accept !== true || !fields.service || !fields.packageName || !fields.company ||
      !fields.name || !fields.designation || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email) || fields.phone.length < 8 ||
      (fields.gstin && !/^[0-9A-Z]{15}$/.test(fields.gstin))) {
    res.status(400).json({ error: "Please check your details. GSTIN, if given, has 15 characters." });
    return;
  }
  if (!mailConfigured && !previewMode) {
    res.status(503).json({ error: NO_MAIL });
    return;
  }
  // Razorpay is mocked until API keys exist, so only Preview accepts it. A real gateway must verify
  // the payment signature here before the agreement is sent.
  if (method === "online" && !previewMode) {
    res.status(503).json({ error: "Online payment is not available yet. Please choose bank transfer." });
    return;
  }
  const paymentId = text(body.paymentId, 40);
  if (method === "online" && !/^pay_mock_[a-z0-9]+$/.test(paymentId)) {
    res.status(402).json({ error: "The payment was not completed." });
    return;
  }
  if (await throttled(`order:${fields.email}`, res)) return;

  const gst = Math.round(price * GST_RATE);
  const data = {
    ...fields, price, gst, total: price + gst, paymentMethod: method,
    paymentStatus: method === "bank" ? "awaiting_transfer" : "mock_razorpay_no_money_taken",
    ...(method === "online" ? { paymentGateway: "razorpay_mock", paymentId } : {}),
  };
  const [created] = await db.insert(records).values({
    kind: "agreement", title: `${fields.company} – ${fields.service}`.slice(0, 240),
    status: method === "bank" ? "pending" : "awaiting", data, createdBy: "website-order",
  }).returning();
  const orderNo = `LCA-${new Date().getFullYear()}-${String(created.id).padStart(4, "0")}`;
  const [order] = await db.update(records).set({ data: { ...data, orderNo } }).where(eq(records.id, created.id)).returning();

  const sent = method === "online"
    ? await sendAgreement(order)
    : preview(await sendTransferEmail(fields.email, fields.name, orderNo, `${fields.service} – ${fields.packageName}`, rupees(price + gst)));
  res.status(201).json({ orderNo, ...sent });
});

/** A Super Admin records that a bank transfer arrived, which sends the agreement. */
router.post("/orders/:id/confirm-payment", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  if (!actor || getAccessLevel(actor.role, "agreement") !== "full") {
    res.status(403).json({ error: "Only a Super Admin can confirm payments." });
    return;
  }
  const [order] = await db.update(records)
    .set({ status: "awaiting", data: sql`${records.data} || '{"paymentStatus":"transfer_received"}'::jsonb` })
    .where(and(eq(records.id, Number(req.params.id) || 0), eq(records.kind, "agreement"), eq(records.status, "pending")))
    .returning();
  if (!order) {
    res.status(409).json({ error: "This order is not waiting for a transfer." });
    return;
  }
  await writeAuditLog({ actor, action: "payment_confirmed", resourceType: "agreement", resourceId: order.id, details: {} });
  res.json(await sendAgreement(order));
});

/** Orders with where each one stands, for the owner's Agreements screen. */
router.get("/orders", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  if (!actor || getAccessLevel(actor.role, "agreement") !== "full") {
    res.status(403).json({ error: "Only a Super Admin can see orders." });
    return;
  }
  const [orders, links, users] = await Promise.all([
    db.select().from(records).where(eq(records.kind, "agreement")).orderBy(desc(records.id)),
    db.select().from(authRecordsTable).where(and(eq(authRecordsTable.kind, "agreement"), gt(authRecordsTable.expiresAt, new Date()))),
    clerkClient.users.getUserList({ limit: 500 }),
  ]);
  const live = new Set(links.map((link) => link.userId));
  res.json(orders.map((order) => {
    const d = order.data as Record<string, string | number | undefined>;
    const user = users.data.find((item) => item.emailAddresses.some((e) => e.emailAddress === d.email));
    const approved = ["approved", "signed", "active"].includes(order.status);
    return {
      id: order.id, title: order.title, status: order.status, clientId: order.clientId, createdAt: order.createdAt,
      orderNo: d.orderNo, company: d.company ?? order.title, service: d.service, email: d.email, total: d.total,
      paymentStatus: d.paymentStatus, signedCopy: d.signedCopy,
      linkExpired: order.status === "awaiting" && !live.has(`order:${order.id}`),
      login: !approved ? "locked" : user?.lastSignInAt ? "active" : user?.passwordEnabled ? "password_set" : "password_sent",
    };
  }));
});

router.post("/orders/:id/resend", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  if (!actor || getAccessLevel(actor.role, "agreement") !== "full") {
    res.status(403).json({ error: "Only a Super Admin can resend agreement links." });
    return;
  }
  const [order] = await db.select().from(records)
    .where(and(eq(records.id, Number(req.params.id) || 0), eq(records.kind, "agreement"), eq(records.status, "awaiting")));
  if (!order) {
    res.status(409).json({ error: "This order is not waiting for approval." });
    return;
  }
  await writeAuditLog({ actor, action: "agreement_link_sent", resourceType: "agreement", resourceId: order.id, details: {} });
  res.json(await sendAgreement(order));
});

/** "Send the email again" on the login screen. The answer never says whether an order exists. */
router.post("/orders/resend", async (req, res): Promise<void> => {
  const email = text(req.body?.email, 200).toLowerCase();
  if (await throttled(`resend:${email}`, res)) return;
  const [order] = await db.select().from(records)
    .where(and(eq(records.kind, "agreement"), eq(records.status, "awaiting"), sql`${records.data}->>'email' = ${email}`))
    .orderBy(desc(records.id)).limit(1);
  res.json(order ? await sendAgreement(order) : {});
});

async function findOrder(req: Request, res: Response): Promise<PortalRecord | null> {
  const link = await store.get("agreement", store.hash(text(req.params.token, 100)));
  const [order] = link
    ? await db.select().from(records).where(and(eq(records.id, Number(link.data.id)), eq(records.kind, "agreement")))
    : [];
  if (!order || order.status === "cancelled" || order.status === "expired") {
    res.status(410).json({ error: "This agreement link has expired. Please contact our team for a new one." });
    return null;
  }
  return order;
}

router.get("/orders/agreement/:token", async (req, res): Promise<void> => {
  const order = await findOrder(req, res);
  if (order) res.json(summary(order));
});

/** Creates the client record and login. An existing team account is never changed. */
async function openAccount(order: PortalRecord): Promise<string | null> {
  const d = order.data as Record<string, string>;
  const { data: found } = await clerkClient.users.getUserList({ emailAddress: [d.email], limit: 1 });
  const existing = found[0];
  if (existing && roleFor(existing.publicMetadata) !== "client_user") return null;

  const [client] = await db.insert(records).values({
    kind: "client", title: d.company, status: "active", createdBy: "website-order",
    data: { mainContact: `${d.name}, ${d.designation}`, phone: d.phone, email: d.email, gstin: d.gstin, services: [d.service] },
  }).returning();
  await db.update(records).set({ clientId: client.id }).where(eq(records.id, order.id));

  if (existing) {
    const assigned = (existing.publicMetadata.assignedClientIds as string[] | undefined) ?? [];
    await clerkClient.users.updateUserMetadata(existing.id, { publicMetadata: { assignedClientIds: [...assigned, String(client.id)] } });
    return existing.id;
  }
  const [firstName, ...rest] = d.name.split(/\s+/);
  const user = await clerkClient.users.createUser({
    emailAddress: [d.email], firstName, lastName: rest.join(" ") || undefined, skipPasswordRequirement: true,
    publicMetadata: { role: "client_user", assignedClientIds: [String(client.id)] },
  });
  return user.id;
}

async function accept(req: Request, res: Response, order: PortalRecord, status: "approved" | "signed", extra: Record<string, unknown>) {
  // Claim the order first, so a double click cannot open two accounts.
  const [claimed] = await db.update(records)
    .set({ status, data: { ...order.data, ...extra, approvedAt: new Date().toISOString() } })
    .where(and(eq(records.id, order.id), eq(records.status, "awaiting")))
    .returning();
  if (!claimed) {
    res.status(409).json({ error: "This agreement has already been dealt with." });
    return;
  }
  let userId: string | null;
  try {
    userId = await openAccount(claimed);
  } catch (error) {
    await db.update(records).set({ status: "awaiting" }).where(eq(records.id, order.id));
    throw error;
  }
  const agreementLink = `${appUrl()}/agreement/${text(req.params.token, 100)}`;
  const sent = userId ? await sendPassword(claimed, userId, agreementLink) : {};
  res.json({ ...summary(claimed), needsTeam: !userId, ...sent });
}

router.post("/orders/agreement/:token/approve", async (req, res): Promise<void> => {
  const order = await findOrder(req, res);
  if (!order) return;
  const name = text(req.body?.name, 100);
  const designation = text(req.body?.designation, 100);
  if (!name || !designation || req.body?.agree !== true) {
    res.status(400).json({ error: "Enter your name and designation, and tick the box." });
    return;
  }
  await accept(req, res, order, "approved", { approvedBy: name, approvedDesignation: designation, approvalMethod: "online" });
});

router.post("/orders/agreement/:token/upload-url", async (req, res): Promise<void> => {
  const order = await findOrder(req, res);
  if (!order) return;
  if (order.status !== "awaiting" || !COPY_TYPES.has(req.body?.contentType) || !(Number(req.body?.size) <= MAX_COPY)) {
    res.status(400).json({ error: "Choose a PDF, JPG or PNG up to 10 MB." });
    return;
  }
  const uploadURL = await storage.getObjectEntityUploadURL();
  res.json({ uploadURL, objectPath: storage.normalizeObjectEntityPath(uploadURL) });
});

router.post("/orders/agreement/:token/signed-copy", async (req, res): Promise<void> => {
  const order = await findOrder(req, res);
  if (!order) return;
  const objectPath = text(req.body?.objectPath, 200);
  if (req.body?.agree !== true || !/^\/objects\/uploads\/[a-f0-9-]{36}$/i.test(objectPath)) {
    res.status(400).json({ error: "Upload the signed copy and tick the box." });
    return;
  }
  let meta;
  try {
    meta = await (await storage.getObjectEntityFile(objectPath)).getMetadata();
  } catch (error) {
    if (!(error instanceof ObjectNotFoundError)) throw error;
    res.status(404).json({ error: "The uploaded file could not be found." });
    return;
  }
  if (!meta.size || meta.size > MAX_COPY || !COPY_TYPES.has(String(meta.contentType)) || meta.metadata?.["custom:aclPolicy"]) {
    res.status(400).json({ error: "Choose a PDF, JPG or PNG up to 10 MB." });
    return;
  }
  // Only managers and Super Admins pass the staff rule for an agreement.
  await storage.trySetObjectEntityAclPolicy(objectPath, {
    owner: "website-order", visibility: "private",
    aclRules: [{ group: { type: ObjectAccessGroupType.STAFF, id: String(order.id) }, permission: ObjectPermission.READ }],
  });
  await accept(req, res, order, "signed", { signedCopy: objectPath, approvedBy: order.data.name, approvedDesignation: order.data.designation, approvalMethod: "signed_upload" });
});

router.post("/orders/agreement/:token/password-email", async (req, res): Promise<void> => {
  const order = await findOrder(req, res);
  if (!order) return;
  if (!["approved", "signed"].includes(order.status)) {
    res.status(409).json({ error: "Approve the agreement first." });
    return;
  }
  const d = order.data as Record<string, string>;
  if (await throttled(`password:${d.email}`, res)) return;
  const { data: found } = await clerkClient.users.getUserList({ emailAddress: [d.email], limit: 1 });
  // Only a new account without a password gets another link from here.
  if (!found[0] || found[0].passwordEnabled || roleFor(found[0].publicMetadata) !== "client_user") {
    res.json({});
    return;
  }
  res.json(await sendPassword(order, found[0].id, `${appUrl()}/agreement/${text(req.params.token, 100)}`));
});

/** True when an email has an order whose agreement is still waiting. */
export async function hasPendingOrder(email: string): Promise<boolean> {
  const [order] = await db.select({ id: records.id }).from(records)
    .where(and(eq(records.kind, "agreement"), inArray(records.status, ["awaiting", "pending"]), sql`${records.data}->>'email' = ${email}`))
    .limit(1);
  return Boolean(order);
}

export default router;
