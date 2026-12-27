import { integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/** Short-lived sign-in state: codes, lockouts, verified sessions, reset links and authenticator secrets. */
export const authRecordsTable = pgTable(
  "auth_records",
  {
    kind: text("kind").notNull(),
    key: text("key").notNull(),
    userId: text("user_id"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.kind, table.key] })],
);
