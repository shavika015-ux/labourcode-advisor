import { jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const appUsersTable = pgTable("app_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  role: text("role").notNull().default("unassigned"),
  assignedClientIds: jsonb("assigned_client_ids").$type<string[]>().notNull().default([]),
  passwordHash: text("password_hash"),
  status: text("status").notNull().default("invited"),
  inviteTokenHash: text("invite_token_hash"),
  inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
}, (table) => ({
  emailUnique: uniqueIndex("app_users_email_unique").on(table.email),
  inviteTokenUnique: uniqueIndex("app_users_invite_token_unique").on(table.inviteTokenHash),
}));

export type AppUser = typeof appUsersTable.$inferSelect;
