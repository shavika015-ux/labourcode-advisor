import { jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const enquiriesTable = pgTable("enquiries", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  email: text("email").notNull(),
  name: text("name"),
  phone: text("phone"),
  company: text("company"),
  service: text("service"),
  headcount: text("headcount"),
  location: text("location"),
  message: text("message"),
  preferredDate: text("preferred_date"),
  preferredTime: text("preferred_time"),
  timezone: text("timezone"),
  leadStage: text("lead_stage").notNull().default("new"),
  assignedTo: text("assigned_to"),
  activity: jsonb("activity").$type<{ body: string; author: string; createdAt: string }[]>().notNull().default([]),
  followUpAt: timestamp("follow_up_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});
