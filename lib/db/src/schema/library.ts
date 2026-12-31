import { boolean, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export type LibraryCollection = "minimum-wage" | "e-library";

export interface LibraryFilterValues {
  [key: string]: string;
}

export const libraryFiltersTable = pgTable("library_filters", {
  id: serial("id").primaryKey(),
  collection: text("collection").$type<LibraryCollection>().notNull(),
  key: text("key").notNull(),
  label: text("label").notNull(),
  options: jsonb("options").$type<string[]>().notNull().default([]),
  isBuiltIn: boolean("is_built_in").notNull().default(false),
  position: integer("position").notNull().default(0),
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => ({
  collectionKeyUnique: uniqueIndex("library_filters_collection_key_unique").on(table.collection, table.key),
}));

export const libraryEntriesTable = pgTable("library_entries", {
  id: serial("id").primaryKey(),
  collection: text("collection").$type<LibraryCollection>().notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull().default(""),
  resourceUrl: text("resource_url"),
  filterValues: jsonb("filter_values").$type<LibraryFilterValues>().notNull().default({}),
  status: text("status").notNull().default("draft"),
  publishedContent: jsonb("published_content").$type<{
    title: string;
    summary: string;
    body: string;
    resourceUrl: string | null;
    filterValues: LibraryFilterValues;
  } | null>(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type LibraryFilter = typeof libraryFiltersTable.$inferSelect;
export type LibraryEntry = typeof libraryEntriesTable.$inferSelect;
