import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export type PortalRecordData = Record<string, unknown>;

export const portalRecordsTable = pgTable("portal_records", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("open"),
  data: jsonb("data").$type<PortalRecordData>().notNull().default({}),
  assignedTo: text("assigned_to"),
  clientId: integer("client_id"),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type PortalRecord = typeof portalRecordsTable.$inferSelect;
