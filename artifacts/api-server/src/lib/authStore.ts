import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { authRecordsTable as records, db } from "@workspace/db";

const secret = process.env.SESSION_SECRET;
if (!secret) throw new Error("SESSION_SECRET is required.");
const cipherKey = createHash("sha256").update(secret).digest();

export const hash = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
export const randomToken = () => randomBytes(24).toString("base64url");
export const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000);

const where = (kind: string, key: string) => and(eq(records.kind, kind), eq(records.key, key));

export async function get(kind: string, key: string) {
  const [row] = await db.select().from(records).where(and(where(kind, key), gt(records.expiresAt, new Date())));
  return row ?? null;
}

export async function put(row: typeof records.$inferInsert) {
  await db.insert(records).values(row).onConflictDoUpdate({ target: [records.kind, records.key], set: row });
}

/** Removes and returns a live record, so a token can only be used once. */
export async function take(kind: string, key: string) {
  const [row] = await db.delete(records).where(and(where(kind, key), gt(records.expiresAt, new Date()))).returning();
  return row ?? null;
}

export async function revokeForUser(kind: string, userId: string) {
  await db.delete(records).where(and(eq(records.kind, kind), eq(records.userId, userId)));
}

export const MAX_TRIES = 5;

/** Counts an attempt before it is checked, so parallel guesses cannot exceed the limit. */
export async function countAttempt(email: string): Promise<number> {
  const until = inMinutes(30);
  const [row] = await db
    .insert(records)
    .values({ kind: "lock", key: email, attempts: 1, expiresAt: until })
    .onConflictDoUpdate({
      target: [records.kind, records.key],
      set: {
        attempts: sql`case when ${records.expiresAt} < now() then 1 else ${records.attempts} + 1 end`,
        expiresAt: sql`case when ${records.attempts} >= ${MAX_TRIES} and ${records.expiresAt} > now() then ${records.expiresAt} else ${until.toISOString()}::timestamptz end`,
      },
    })
    .returning();
  return row.attempts;
}

/** Gives back the attempt used by a correct password that still needs a second step. */
export async function refundAttempt(email: string) {
  await db.update(records).set({ attempts: sql`greatest(${records.attempts} - 1, 0)` }).where(where("lock", email));
}

export async function clearAttempts(email: string) {
  await db.delete(records).where(where("lock", email));
}

export function encrypt(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey, iv);
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function decrypt(value: string): string {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", cipherKey, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}
