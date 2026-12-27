import { randomInt } from "node:crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { loadActor, roleFor, type AppRole } from "../lib/adminAccess";
import * as store from "../lib/authStore";
import { hasPendingOrder } from "./orders";
import { mailConfigured, previewMode, sendCodeEmail, sendResetEmail } from "../lib/mailer";
import { matchTotp, newSecret, totpAt } from "../lib/totp";

const router: IRouter = Router();

type Portal = "client" | "staff" | "admin";
type User = Awaited<ReturnType<typeof clerkClient.users.getUser>>;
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
  const { data } = await clerkClient.users.getUserList({ emailAddress: [email], limit: 1 });
  return data[0] && !data[0].banned ? data[0] : null;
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

/** A one-time Clerk ticket, plus the proof that marks the new session as fully verified. */
async function issueSession(userId: string) {
  const { token } = await clerkClient.signInTokens.createSignInToken({ userId, expiresInSeconds: 120 });
  const proof = store.randomToken();
  await store.put({ kind: "proof", key: store.hash(proof), userId, expiresAt: store.inMinutes(3) });
  return { ticket: token, proof };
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
  if (!user || !user.passwordEnabled) {
    let pending = Boolean(user);
    if (!user && portal === "client") {
      const invitations = await clerkClient.invitations.getInvitationList({ status: "pending", query: email });
      pending = invitations.data.some((item) => item.emailAddress.toLowerCase() === email) || await hasPendingOrder(email);
    }
    if (pending && portal === "client") {
      res.status(403).json({ error: "Your login is not active yet", code: "not_active" });
      return;
    }
    reject(res, attempts, "That email or password is not right.");
    return;
  }
  try {
    await clerkClient.users.verifyPassword({ userId: user.id, password });
  } catch (error) {
    const status = (error as { status?: number }).status;
    if (status !== 400 && status !== 422) throw error;
    reject(res, attempts, "That email or password is not right.");
    return;
  }

  const actual = portalFor(roleFor(user.publicMetadata));
  if (actual !== portal) {
    res.status(403).json({
      error: actual ? `This account signs in from the ${actual === "admin" ? "Owner" : actual === "staff" ? "Staff" : "Client"} login.` : "This account has no portal access yet. Please contact our team.",
    });
    return;
  }

  if (portal === "client") {
    await store.clearAttempts(email);
    res.json({ status: "signed", ...(await issueSession(user.id)) });
    return;
  }
  if (portal === "staff") {
    const device = deviceToken(req);
    if (device && (await store.get("device", store.hash(device)))?.userId === user.id) {
      await store.clearAttempts(email);
      res.json({ status: "signed", ...(await issueSession(user.id)) });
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
  const userId = user && roleFor(user.publicMetadata) === "client_user" ? user.id : null;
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
    res.cookie(DEVICE_COOKIE, device, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth", maxAge: 30 * 86_400_000 });
  }
  res.json({ ...(await issueSession(userId)), backupCodes });
});

router.get("/auth/session", async (req, res): Promise<void> => {
  const actor = await loadActor(req, { allowUnverified: true });
  const { sessionId } = getAuth(req);
  if (!actor || !sessionId) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const portal = portalFor(actor.role);
  const required = portal === "admin" || portal === "staff";
  res.json({ portal, verified: !required || Boolean(await store.get("session", sessionId)) });
});

router.post("/auth/session", async (req, res): Promise<void> => {
  const { sessionId, userId } = getAuth(req);
  const proof = await store.take("proof", store.hash(text(req.body?.proof)));
  if (!sessionId || !userId || proof?.userId !== userId) {
    res.status(401).json({ error: "Please sign in again." });
    return;
  }
  await store.put({ kind: "session", key: sessionId, userId, expiresAt: store.inMinutes(60 * 24 * 30) });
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
  if (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    res.status(400).json({ error: "The password does not meet all the rules." });
    return;
  }
  const record = await store.get("reset", key);
  if (!record?.userId) {
    res.status(410).json({ error: "This link has expired or was already used." });
    return;
  }
  try {
    await clerkClient.users.updateUser(record.userId, { password, signOutOfOtherSessions: true });
  } catch (error) {
    const message = (error as { errors?: { longMessage?: string }[] }).errors?.[0]?.longMessage;
    if (!message) throw error;
    res.status(400).json({ error: message });
    return;
  }
  await store.take("reset", key);
  await store.revokeForUser("device", record.userId);
  await store.revokeForUser("session", record.userId);
  await store.clearAttempts(String(record.data.email));
  res.status(204).end();
});

export default router;
