import { randomInt } from "node:crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq, gt, ne } from "drizzle-orm";
import { appUsersTable, authRecordsTable, db } from "@workspace/db";
import type { AppUser } from "@workspace/db/schema";
import { loadActor, roleFor, type AppRole } from "../lib/adminAccess";
import * as store from "../lib/authStore";
import { hasPendingOrder } from "./orders";
import { mailConfigured, previewMode, sendCodeEmail, sendResetEmail } from "../lib/mailer";
import { matchTotp, newSecret, totpAt } from "../lib/totp";
import { hashPassword, passwordIsStrong, verifyPassword } from "../lib/passwords";

const router: IRouter = Router();

type Portal = "client" | "staff" | "admin";
type User = AppUser;
type Challenge = {
  email: string;
  method: "email" | "totp";
  portal: Portal;
  codeHash?: string;
  sentAt?: number;
  enrolSecret?: string;
};

const DEVICE_COOKIE = "lca_device";
const LOCKED = "Too many failed attempts. This login is locked for 30 minutes.";
const NO_MAIL = "Email is not set up yet, so we cannot send a code. Please contact our team.";

const text = (value: unknown, max = 200) => (typeof value === "string" ? value.slice(0, max) : "");
const emailOf = (value: unknown) => text(value).trim().toLowerCase();
const mask = (email: string) => email.replace(/^(.)[^@]*/, "$1•••");
const portalFor = (role: AppRole): Portal | null =>
  role === "super_admin" ? "admin" : role === "client_user" ? "client" : role === "unassigned" ? null : "staff";

async function findUser(email: string): Promise<User | null> {
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.email, email)).limit(1);
  return user?.status === "active" ? user : null;
}

/** Records the attempt and answers "locked" when the limit is passed. */
async function guard(email: string, res: Response): Promise<number | null> {
  const attempts = await store.countAttempt(email);
  if (attempts > store.MAX_TRIES) {
    res.status(423).json({ error: LOCKED });
    return null;
  }
  return attempts;
}

function reject(res: Response, attempts: number, message: string) {
  const left = store.MAX_TRIES - attempts;
  if (left <= 0) res.status(423).json({ error: LOCKED });
  else res.status(401).json({ error: `${message} You have ${left} ${left === 1 ? "try" : "tries"} left.` });
}

/** Creates an opaque, revocable app session after all required login checks pass. */
async function issueSession(res: Response, userId: string, remember = true) {
  const token = store.randomToken();
  const expiresAt = store.inMinutes(60 * 24 * 30);
  await store.put({ kind: "session", key: store.hash(token), userId, expiresAt });
  await db.update(appUsersTable).set({ lastSignInAt: new Date(), updatedAt: new Date() })
    .where(eq(appUsersTable.id, userId));
  res.cookie("lca_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: 30 * 86_400_000 } : {}),
  });
}

async function emailChallenge(id: string, userId: string | null, data: Challenge) {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await store.put({
    kind: "challenge",
    key: id,
    userId,
    data: { ...data, codeHash: store.hash(`${id}:${code}`), sentAt: Date.now() },
    expiresAt: store.inMinutes(10),
  });
  // Unknown addresses get the same screen but no code, so accounts cannot be discovered.
  if (userId) await sendCodeEmail(data.email, code);
  return {
    status: "code" as const,
    challengeId: id,
    method: "email" as const,
    maskedEmail: mask(data.email),
    ...(previewMode && userId ? { previewCode: code } : {}),
  };
}

async function totpChallenge(userId: string, data: Challenge) {
  const id = store.randomToken();
  const saved = await store.get("totp", userId);
  const enrolSecret = saved ? undefined : newSecret();
  await store.put({
    kind: "challenge",
    key: id,
    userId,
    data: { ...data, ...(enrolSecret ? { enrolSecret: store.encrypt(enrolSecret) } : {}) },
    expiresAt: store.inMinutes(10),
  });
  const secret = enrolSecret ?? store.decrypt(String(saved!.data.secret));
  return {
    status: "code" as const,
    challengeId: id,
    method: "totp" as const,
    maskedEmail: mask(data.email),
    ...(enrolSecret
      ? { enrol: { secret: enrolSecret, uri: `otpauth://totp/Labour%20Code%20Advisor:${encodeURIComponent(data.email)}?secret=${enrolSecret}&issuer=Labour%20Code%20Advisor` } }
      : {}),
    ...(previewMode ? { previewCode: totpAt(secret) } : {}),
  };
}

function deviceToken(req: Request): string {
  return req.headers.cookie?.match(new RegExp(`(?:^|; )${DEVICE_COOKIE}=([\\w-]+)`))?.[1] ?? "";
}

router.post("/auth/password", async (req, res): Promise<void> => {
  const email = emailOf(req.body?.email);
  const password = text(req.body?.password, 500);
  const portal = text(req.body?.portal) as Portal;
  if (!email.includes("@") || !password || !["client", "staff", "admin"].includes(portal)) {
    res.status(400).json({ error: "Enter your work email and password." });
    return;
  }
  const attempts = await guard(email, res);
  if (attempts === null) return;

  const user = await findUser(email);
  if (!user || !user.passwordHash) {
    const [invitation] = await db.select({ id: appUsersTable.id }).from(appUsersTable)
      .where(eq(appUsersTable.email, email)).limit(1);
    const pending = Boolean(invitation) || (portal === "client" && await hasPendingOrder(email));
    if (pending && portal === "client") {
      res.status(403).json({ error: "Your login is not active yet", code: "not_active" });
      return;
    }
    reject(res, attempts, "That email or password is not right.");
    return;
  }
  try {
    if (!(await verifyPassword(password, user.passwordHash))) throw { status: 422 };
  } catch (error) {
    const status = (error as { status?: number }).status;
    if (status !== 400 && status !== 422) throw error;
    reject(res, attempts, "That email or password is not right.");
    return;
  }

  const actual = portalFor(roleFor({ role: user.role }));
  if (actual !== portal) {
    res.status(403).json({
      error: actual ? `This account signs in from the ${actual === "admin" ? "Owner" : actual === "staff" ? "Staff" : "Client"} login.` : "This account has no portal access yet. Please contact our team.",
    });
    return;
  }

  if (portal === "client") {
    await store.clearAttempts(email);
    await issueSession(res, user.id, req.body?.remember === true);
    res.json({ status: "signed" });
    return;
  }
  if (portal === "staff") {
    const device = deviceToken(req);
    if (device && (await store.get("device", store.hash(device)))?.userId === user.id) {
      await store.clearAttempts(email);
      await issueSession(res, user.id);
      res.json({ status: "signed" });
      return;
    }
  }
  // Earlier failures stay counted until the second step succeeds.
  await store.refundAttempt(email);
  if (portal === "admin") {
    res.json(await totpChallenge(user.id, { email, method: "totp", portal }));
    return;
  }
  if (!mailConfigured && !previewMode) {
    res.status(503).json({ error: NO_MAIL });
    return;
  }
  res.json(await emailChallenge(store.randomToken(), user.id, { email, method: "email", portal }));
});

/** Passwordless sign-in, for client accounts only. */
router.post("/auth/email-code", async (req, res): Promise<void> => {
  const email = emailOf(req.body?.email);
  if (!email.includes("@")) {
    res.status(400).json({ error: "Enter your work email." });
    return;
  }
  if (!mailConfigured && !previewMode) {
    res.status(503).json({ error: NO_MAIL });
    return;
  }
  if ((await store.get("lock", email))?.attempts! >= store.MAX_TRIES) {
    res.status(423).json({ error: LOCKED });
    return;
  }
  if (await store.get("sent", email)) {
    res.status(429).json({ error: "Please wait 30 seconds before asking for another code." });
    return;
  }
  await store.put({ kind: "sent", key: email, expiresAt: store.inMinutes(0.5) });
  const user = await findUser(email);
  const userId = user && roleFor({ role: user.role }) === "client_user" ? user.id : null;
  res.json(await emailChallenge(store.randomToken(), userId, { email, method: "email", portal: "client" }));
});

router.post("/auth/resend", async (req, res): Promise<void> => {
  const id = text(req.body?.challengeId);
  const challenge = await store.get("challenge", id);
  const data = challenge?.data as Challenge | undefined;
  if (!challenge || data?.method !== "email") {
    res.status(410).json({ error: "This code has expired. Please start again." });
    return;
  }
  if (Date.now() - (data.sentAt ?? 0) < 30_000) {
    res.status(429).json({ error: "Please wait 30 seconds before asking for another code." });
    return;
  }
  res.json(await emailChallenge(id, challenge.userId, data));
});

router.post("/auth/verify", async (req, res): Promise<void> => {
  const id = text(req.body?.challengeId);
  const code = text(req.body?.code, 20).replace(/\s/g, "").toUpperCase();
  const challenge = await store.get("challenge", id);
  if (!challenge) {
    res.status(410).json({ error: "This code has expired. Please ask for a new one." });
    return;
  }
  const data = challenge.data as Challenge;
  const attempts = await guard(data.email, res);
  if (attempts === null) return;

  const userId = challenge.userId;
  let valid = false;
  let backupCodes: string[] | undefined;
  if (userId && data.method === "email") {
    valid = data.codeHash === store.hash(`${id}:${code}`);
  } else if (userId) {
    const saved = await store.get("totp", userId);
    const forever = store.inMinutes(60 * 24 * 365 * 50);
    if (saved) {
      const backups = saved.data.backups as string[];
      const step = matchTotp(store.decrypt(String(saved.data.secret)), code, Number(saved.data.lastStep));
      const backup = store.hash(`${userId}:${code}`);
      valid = step !== null || backups.includes(backup);
      if (valid) {
        await store.put({ kind: "totp", key: userId, userId, expiresAt: forever, data: { ...saved.data, lastStep: step ?? saved.data.lastStep, backups: backups.filter((item) => item !== backup) } });
      }
    } else if (data.enrolSecret) {
      const step = matchTotp(store.decrypt(data.enrolSecret), code);
      valid = step !== null;
      if (valid) {
        backupCodes = Array.from({ length: 8 }, () => store.randomToken().replace(/[^a-z0-9]/gi, "").slice(0, 10).toUpperCase());
        await store.put({ kind: "totp", key: userId, userId, expiresAt: forever, data: { secret: data.enrolSecret, lastStep: step, backups: backupCodes.map((item) => store.hash(`${userId}:${item}`)) } });
      }
    }
  }
  if (!valid || !userId) {
    reject(res, attempts, "That code is not right.");
    return;
  }
  if (!(await store.take("challenge", id))) {
    res.status(410).json({ error: "This code has already been used." });
    return;
  }
  await store.clearAttempts(data.email);
  if (req.body?.remember === true && data.portal === "staff") {
    const device = store.randomToken();
    await store.put({ kind: "device", key: store.hash(device), userId, expiresAt: store.inMinutes(60 * 24 * 30) });
    res.cookie(DEVICE_COOKIE, device, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth", maxAge: 30 * 86_400_000 });
  }
  await issueSession(res, userId, data.portal !== "client" || req.body?.remember === true);
  res.json({ backupCodes });
});

router.get("/auth/session", async (req, res): Promise<void> => {
  const actor = await loadActor(req);
  if (!actor) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.id, actor.userId)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  res.json({
    portal: portalFor(actor.role),
    verified: true,
    sessionId: store.hash(req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1] ?? ""),
    user: {
      id: user.id,
      emailAddress: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName,
      role: user.role,
      assignedClientIds: user.assignedClientIds,
    },
  });
});

router.post("/auth/session", async (req, res): Promise<void> => {
  if (!(await loadActor(req))) {
    res.status(401).json({ error: "Please sign in again." });
    return;
  }
  res.status(204).end();
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1];
  if (token) await store.take("session", store.hash(token));
  res.clearCookie("lca_session", { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.clearCookie(DEVICE_COOKIE, { path: "/api/auth", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.status(204).end();
});

router.get("/auth/password-status", async (req, res): Promise<void> => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1];
  if (!token) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const [session] = await db.select({ userId: authRecordsTable.userId }).from(authRecordsTable)
    .where(and(
      eq(authRecordsTable.kind, "session"),
      eq(authRecordsTable.key, store.hash(token)),
      gt(authRecordsTable.expiresAt, new Date()),
    )).limit(1);
  if (!session?.userId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.id, session.userId)).limit(1);
  if (!user || user.status !== "active") {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  res.json({ hasPassword: Boolean(user.passwordHash) });
});

router.post("/auth/change-password", async (req, res): Promise<void> => {
  const token = req.headers.cookie?.match(/(?:^|;\s*)lca_session=([A-Za-z0-9_-]+)/)?.[1];
  if (!token) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const sessionKey = store.hash(token);
  const [session] = await db.select({ userId: authRecordsTable.userId }).from(authRecordsTable)
    .where(and(
      eq(authRecordsTable.kind, "session"),
      eq(authRecordsTable.key, sessionKey),
      gt(authRecordsTable.expiresAt, new Date()),
    )).limit(1);
  if (!session?.userId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.id, session.userId)).limit(1);
  if (!user || user.status !== "active") {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const currentPassword = text(req.body?.currentPassword, 500);
  const newPassword = text(req.body?.newPassword, 500);
  if (!passwordIsStrong(newPassword)) {
    res.status(400).json({ error: "Use at least 12 characters with uppercase and lowercase letters and a number." });
    return;
  }
  if (user.passwordHash) {
    if (!currentPassword) {
      res.status(400).json({ error: "Enter your current password." });
      return;
    }
    const attempts = await guard(user.email, res);
    if (attempts === null) return;
    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      res.status(401).json({ error: "The current password is not correct." });
      return;
    }
    if (await verifyPassword(newPassword, user.passwordHash)) {
      res.status(400).json({ error: "Choose a password you have not used before." });
      return;
    }
  }

  await db.update(appUsersTable)
    .set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() })
    .where(eq(appUsersTable.id, user.id));
  await db.delete(authRecordsTable).where(and(
    eq(authRecordsTable.kind, "session"),
    eq(authRecordsTable.userId, user.id),
    ne(authRecordsTable.key, sessionKey),
  ));
  await store.revokeForUser("device", user.id);
  await store.clearAttempts(user.email);
  res.status(204).end();
});

router.get("/auth/invitation", async (req, res): Promise<void> => {
  const tokenHash = store.hash(text(req.query.token, 200));
  const [user] = await db.select().from(appUsersTable).where(eq(appUsersTable.inviteTokenHash, tokenHash)).limit(1);
  if (!user || user.status !== "invited" || !user.inviteExpiresAt || user.inviteExpiresAt <= new Date()) {
    res.status(410).json({ error: "This invitation has expired or was already used." });
    return;
  }
  res.json({
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  });
});

router.post("/auth/invitation", async (req, res): Promise<void> => {
  const tokenHash = store.hash(text(req.body?.token, 200));
  const password = text(req.body?.password, 500);
  const firstName = text(req.body?.firstName, 100).trim();
  const lastName = text(req.body?.lastName, 100).trim();
  if (!passwordIsStrong(password)) {
    res.status(400).json({ error: "Use at least 12 characters with a lowercase letter, uppercase letter, and number." });
    return;
  }
  if (!firstName || !lastName) {
    res.status(400).json({ error: "Enter your first and last name." });
    return;
  }
  const [accepted] = await db.update(appUsersTable).set({
    firstName,
    lastName,
    passwordHash: await hashPassword(password),
    status: "active",
    inviteTokenHash: null,
    inviteExpiresAt: null,
    updatedAt: new Date(),
  }).where(and(
    eq(appUsersTable.inviteTokenHash, tokenHash),
    eq(appUsersTable.status, "invited"),
    gt(appUsersTable.inviteExpiresAt, new Date()),
  )).returning({ id: appUsersTable.id });
  if (!accepted) {
    res.status(410).json({ error: "This invitation has expired or was already used." });
    return;
  }
  res.status(204).end();
});

function appUrl(): string {
  const domain = (process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN || "").split(",")[0];
  return (process.env.APP_URL || `https://${domain}`).replace(/\/$/, "");
}

router.post("/auth/forgot", async (req, res): Promise<void> => {
  const email = emailOf(req.body?.email);
  if (!email.includes("@")) {
    res.status(400).json({ error: "Enter your work email." });
    return;
  }
  if (!mailConfigured && !previewMode) {
    res.status(503).json({ error: "Email is not set up yet, so we cannot send a reset link. Please contact our team." });
    return;
  }
  let previewLink: string | undefined;
  const user = await findUser(email);
  if (user && !(await store.get("reset-sent", email))) {
    await store.put({ kind: "reset-sent", key: email, expiresAt: store.inMinutes(1) });
    const token = store.randomToken();
    await store.revokeForUser("reset", user.id);
    await store.put({ kind: "reset", key: store.hash(token), userId: user.id, data: { email }, expiresAt: store.inMinutes(30) });
    await sendResetEmail(email, `${appUrl()}/reset-password?token=${token}`);
    if (previewMode) previewLink = `/reset-password?token=${token}`;
  }
  res.json({ previewLink });
});

router.get("/auth/reset/:token", async (req, res): Promise<void> => {
  const record = await store.get("reset", store.hash(text(req.params.token)));
  if (!record) {
    res.status(410).json({ error: "This link has expired or was already used." });
    return;
  }
  res.json({ email: record.data.email, setup: record.data.setup === true });
});

router.post("/auth/reset", async (req, res): Promise<void> => {
  const key = store.hash(text(req.body?.token));
  const password = text(req.body?.password, 500);
  if (!passwordIsStrong(password)) {
    res.status(400).json({ error: "The password does not meet all the rules." });
    return;
  }
  const record = await store.take("reset", key);
  if (!record?.userId) {
    res.status(410).json({ error: "This link has expired or was already used." });
    return;
  }
  await db.update(appUsersTable)
    .set({ passwordHash: await hashPassword(password), status: "active", updatedAt: new Date() })
    .where(eq(appUsersTable.id, record.userId));
  await store.revokeForUser("device", record.userId);
  await store.revokeForUser("session", record.userId);
  await store.clearAttempts(String(record.data.email));
  res.status(204).end();
});

export default router;
