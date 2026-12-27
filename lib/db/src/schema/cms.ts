import { integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export interface CmsSection {
  id: string;
  type: string;
  title: string;
  enabled: boolean;
  content: Record<string, unknown>;
}

export interface CmsMenuItem {
  id: string;
  parentId: string | null;
  label: string;
  path: string | null;
  kind: string;
  opensNewTab: boolean;
  position: number;
}

export const cmsPagesTable = pgTable("cms_pages", {
  id: serial("id").primaryKey(),
  path: text("path").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  menuLabel: text("menu_label"),
  category: text("category"),
  intro: text("intro"),
  status: text("status").notNull().default("draft"),
  template: text("template").notNull().default("standard"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  schemaType: text("schema_type"),
  settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
  sections: jsonb("sections").$type<CmsSection[]>().notNull().default([]),
  publishedContent: jsonb("published_content").$type<Record<string, unknown> | null>(),
  scheduledContent: jsonb("scheduled_content").$type<Record<string, unknown> | null>(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  pathUnique: uniqueIndex("cms_pages_path_unique").on(table.path),
  slugUnique: uniqueIndex("cms_pages_slug_unique").on(table.slug),
}));

export const cmsPageRevisionsTable = pgTable("cms_page_revisions", {
  id: serial("id").primaryKey(),
  pageId: integer("page_id").notNull().references(() => cmsPagesTable.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
  editedBy: text("edited_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cmsMenusTable = pgTable("cms_menus", {
  id: serial("id").primaryKey(),
  placement: text("placement").notNull(),
  items: jsonb("items").$type<CmsMenuItem[]>().notNull().default([]),
  publishedItems: jsonb("published_items").$type<CmsMenuItem[]>().notNull().default([]),
  status: text("status").notNull().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedBy: text("updated_by").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  placementUnique: uniqueIndex("cms_menus_placement_unique").on(table.placement),
}));

export type CmsPage = typeof cmsPagesTable.$inferSelect;
export type CmsMenu = typeof cmsMenusTable.$inferSelect;
