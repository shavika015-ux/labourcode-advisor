import { and, asc, eq, isNotNull } from "drizzle-orm";
import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { db, libraryEntriesTable, libraryFiltersTable, type LibraryCollection, type LibraryEntry, type LibraryFilterValues } from "@workspace/db";
import { actorFromResponse, requireModuleAccess } from "../lib/adminAccess";
import { writeAuditLog } from "../lib/auditLog";

const router: IRouter = Router();
const collections = ["minimum-wage", "e-library"] as const;
const collectionSchema = z.enum(collections);
const STATES_AND_UTS = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry",
];

const optionsSchema = z.array(z.string().trim().min(1).max(100)).min(1).max(100)
  .refine((items) => new Set(items.map((item) => item.toLocaleLowerCase())).size === items.length, "Options must be unique.");
const filterValuesSchema = z.record(z.string().min(1).max(50), z.string().trim().max(120));
const resourceUrlSchema = z.union([z.string().url().max(2048), z.literal("")]).nullable().optional()
  .refine((value) => {
    if (!value) return true;
    try {
      return ["https:", "http:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Use an HTTP or HTTPS link, or leave the link blank.");
const entryFields = {
  collection: collectionSchema,
  title: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(500).default(""),
  body: z.string().trim().min(1).max(20000),
  resourceUrl: resourceUrlSchema,
  filterValues: filterValuesSchema.default({}),
  status: z.enum(["draft", "published"]).default("draft"),
};
const createEntrySchema = z.object(entryFields);
const updateEntrySchema = z.object({
  title: entryFields.title.optional(),
  summary: entryFields.summary.optional(),
  body: entryFields.body.optional(),
  resourceUrl: resourceUrlSchema,
  filterValues: filterValuesSchema.optional(),
  status: z.enum(["draft", "published"]).optional(),
});
const createFilterSchema = z.object({
  collection: collectionSchema,
  label: z.string().trim().min(1).max(60),
  options: optionsSchema,
});
const updateFilterSchema = z.object({
  label: z.string().trim().min(1).max(60),
  options: optionsSchema,
});
const idSchema = z.coerce.number().int().positive();

async function ensureStateFilters() {
  await db.insert(libraryFiltersTable).values(collections.map((collection) => ({
    collection,
    key: "state",
    label: "State",
    options: STATES_AND_UTS,
    isBuiltIn: true,
    position: 0,
    createdBy: "system",
    updatedBy: "system",
  }))).onConflictDoNothing();
}

function filterKey(label: string) {
  return label.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50).replace(/-+$/g, "");
}

function normalizedUrl(value: string | null | undefined) {
  return value?.trim() || null;
}

function contentSnapshot(entry: Pick<LibraryEntry, "title" | "summary" | "body" | "resourceUrl" | "filterValues">) {
  return {
    title: entry.title,
    summary: entry.summary,
    body: entry.body,
    resourceUrl: entry.resourceUrl,
    filterValues: entry.filterValues,
  };
}

async function validateFilterValues(collection: LibraryCollection, values: LibraryFilterValues) {
  const filters = await db.select().from(libraryFiltersTable).where(eq(libraryFiltersTable.collection, collection));
  const known = new Map(filters.map((filter) => [filter.key, filter.options]));
  const normalized: LibraryFilterValues = {};
  for (const [key, rawValue] of Object.entries(values)) {
    const value = rawValue.trim();
    if (!value) continue;
    const options = known.get(key);
    if (!options || !options.includes(value)) {
      return { values: null, error: `Choose a valid option for ${filters.find((item) => item.key === key)?.label ?? key}.` };
    }
    normalized[key] = value;
  }
  return { values: normalized, error: null };
}

async function getFilterValuesInUse(collection: LibraryCollection, key: string, values?: string[]) {
  const entries = await db.select().from(libraryEntriesTable).where(eq(libraryEntriesTable.collection, collection));
  return entries.some((entry) => {
    const draftValue = entry.filterValues[key];
    const publishedValue = entry.publishedContent?.filterValues?.[key];
    const usedValues = [draftValue, publishedValue].filter((value): value is string => Boolean(value));
    return values ? usedValues.some((value) => values.includes(value)) : usedValues.length > 0;
  });
}

function parseId(value: unknown) {
  return idSchema.safeParse(value);
}

router.get("/library/public/:collection", async (req, res): Promise<void> => {
  const collection = collectionSchema.safeParse(req.params.collection);
  if (!collection.success) {
    res.status(400).json({ error: "Choose a valid library." });
    return;
  }
  const filters = await db.select().from(libraryFiltersTable)
    .where(eq(libraryFiltersTable.collection, collection.data))
    .orderBy(asc(libraryFiltersTable.position), asc(libraryFiltersTable.label));
  const rows = await db.select().from(libraryEntriesTable)
    .where(and(
      eq(libraryEntriesTable.collection, collection.data),
      isNotNull(libraryEntriesTable.publishedContent),
    ))
    .orderBy(asc(libraryEntriesTable.title));
  const entries = rows
    .filter((entry) => entry.publishedContent !== null)
    .map((entry) => ({
      id: entry.id,
      collection: entry.collection,
      ...entry.publishedContent!,
      publishedAt: entry.publishedAt,
    }));
  const publicFilters = filters.map(({ collection: filterCollection, key, label, options, isBuiltIn, position }) => ({
    collection: filterCollection, key, label, options, isBuiltIn, position,
  }));
  if (!publicFilters.some((filter) => filter.key === "state")) {
    publicFilters.unshift({
      collection: collection.data,
      key: "state",
      label: "State",
      options: STATES_AND_UTS,
      isBuiltIn: true,
      position: 0,
    });
  }
  res.json({
    filters: publicFilters,
    entries,
  });
});

router.get("/admin/library", requireModuleAccess("cms", "read"), async (req, res): Promise<void> => {
  const parsedCollection = req.query.collection === undefined
    ? undefined
    : collectionSchema.safeParse(req.query.collection);
  if (parsedCollection && !parsedCollection.success) {
    res.status(400).json({ error: "Choose a valid library." });
    return;
  }
  await ensureStateFilters();
  const collection = parsedCollection?.success ? parsedCollection.data : undefined;
  const filters = collection
    ? await db.select().from(libraryFiltersTable).where(eq(libraryFiltersTable.collection, collection))
      .orderBy(asc(libraryFiltersTable.position), asc(libraryFiltersTable.label))
    : await db.select().from(libraryFiltersTable).orderBy(asc(libraryFiltersTable.collection), asc(libraryFiltersTable.position), asc(libraryFiltersTable.label));
  const entries = collection
    ? await db.select().from(libraryEntriesTable).where(eq(libraryEntriesTable.collection, collection))
      .orderBy(asc(libraryEntriesTable.title))
    : await db.select().from(libraryEntriesTable).orderBy(asc(libraryEntriesTable.collection), asc(libraryEntriesTable.title));
  res.json({ filters, entries });
});

router.post("/admin/library/entries", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const parsed = createEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Check the library entry details and try again." });
    return;
  }
  const actor = actorFromResponse(res);
  await ensureStateFilters();
  const validatedFilters = await validateFilterValues(parsed.data.collection, parsed.data.filterValues);
  if (validatedFilters.error || !validatedFilters.values) {
    res.status(400).json({ error: validatedFilters.error });
    return;
  }
  const [entry] = await db.insert(libraryEntriesTable).values({
    ...parsed.data,
    resourceUrl: normalizedUrl(parsed.data.resourceUrl),
    filterValues: validatedFilters.values,
    publishedAt: parsed.data.status === "published" ? new Date() : null,
    publishedContent: parsed.data.status === "published" ? {
      title: parsed.data.title,
      summary: parsed.data.summary,
      body: parsed.data.body,
      resourceUrl: normalizedUrl(parsed.data.resourceUrl),
      filterValues: validatedFilters.values,
    } : null,
    createdBy: actor.userId,
    updatedBy: actor.userId,
  }).returning();
  await writeAuditLog({
    actor, action: "created", resourceType: "library_entry", resourceId: entry.id,
    details: { collection: entry.collection, title: entry.title },
  });
  res.status(201).json(entry);
});

router.patch("/admin/library/entries/:id", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const parsed = updateEntrySchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: "Check the library entry details and try again." });
    return;
  }
  const [existing] = await db.select().from(libraryEntriesTable).where(eq(libraryEntriesTable.id, id.data));
  if (!existing) {
    res.status(404).json({ error: "Library entry not found." });
    return;
  }
  const actor = actorFromResponse(res);
  await ensureStateFilters();
  const nextFilterValues = parsed.data.filterValues ?? existing.filterValues;
  const validatedFilters = await validateFilterValues(existing.collection, nextFilterValues);
  if (validatedFilters.error || !validatedFilters.values) {
    res.status(400).json({ error: validatedFilters.error });
    return;
  }
  const updatedFields = {
    title: parsed.data.title ?? existing.title,
    summary: parsed.data.summary ?? existing.summary,
    body: parsed.data.body ?? existing.body,
    resourceUrl: parsed.data.resourceUrl === undefined ? existing.resourceUrl : normalizedUrl(parsed.data.resourceUrl),
    filterValues: validatedFilters.values,
  };
  const publish = parsed.data.status === "published";
  const [entry] = await db.update(libraryEntriesTable).set({
    ...updatedFields,
    status: publish ? "published" : "draft",
    ...(publish ? {
      publishedAt: new Date(),
      publishedContent: updatedFields,
    } : {}),
    updatedBy: actor.userId,
    updatedAt: new Date(),
  }).where(eq(libraryEntriesTable.id, id.data)).returning();
  await writeAuditLog({
    actor, action: "updated", resourceType: "library_entry", resourceId: entry.id,
    details: { changedFields: Object.keys(parsed.data), published: publish },
  });
  res.json(entry);
});

router.delete("/admin/library/entries/:id", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid library entry." });
    return;
  }
  const [existing] = await db.select().from(libraryEntriesTable).where(eq(libraryEntriesTable.id, id.data));
  if (!existing) {
    res.status(404).json({ error: "Library entry not found." });
    return;
  }
  const actor = actorFromResponse(res);
  await db.delete(libraryEntriesTable).where(eq(libraryEntriesTable.id, existing.id));
  await writeAuditLog({
    actor, action: "deleted", resourceType: "library_entry", resourceId: existing.id,
    details: { collection: existing.collection, title: existing.title },
  });
  res.status(204).end();
});

router.post("/admin/library/filters", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const parsed = createFilterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Check the filter name and options." });
    return;
  }
  const key = filterKey(parsed.data.label);
  if (!key || key === "state") {
    res.status(400).json({ error: "Choose a different name; State is reserved for the built-in filter." });
    return;
  }
  const actor = actorFromResponse(res);
  const [filter] = await db.insert(libraryFiltersTable).values({
    collection: parsed.data.collection,
    key,
    label: parsed.data.label,
    options: parsed.data.options,
    position: 1,
    createdBy: actor.userId,
    updatedBy: actor.userId,
  }).onConflictDoNothing().returning();
  if (!filter) {
    res.status(409).json({ error: "A filter with that name already exists in this library." });
    return;
  }
  await writeAuditLog({
    actor, action: "created", resourceType: "library_filter", resourceId: filter.id,
    details: { collection: filter.collection, label: filter.label },
  });
  res.status(201).json(filter);
});

router.patch("/admin/library/filters/:id", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const parsed = updateFilterSchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: "Check the filter name and options." });
    return;
  }
  const [existing] = await db.select().from(libraryFiltersTable).where(eq(libraryFiltersTable.id, id.data));
  if (!existing) {
    res.status(404).json({ error: "Library filter not found." });
    return;
  }
  if (existing.isBuiltIn) {
    res.status(403).json({ error: "The State filter is built in and cannot be changed." });
    return;
  }
  const collectionFilters = await db.select().from(libraryFiltersTable)
    .where(eq(libraryFiltersTable.collection, existing.collection));
  if (collectionFilters.some((filter) => filter.id !== existing.id && filter.label.toLocaleLowerCase() === parsed.data.label.toLocaleLowerCase())) {
    res.status(409).json({ error: "A filter with that name already exists in this library." });
    return;
  }
  const removedOptions = existing.options.filter((option) => !parsed.data.options.includes(option));
  if (removedOptions.length && await getFilterValuesInUse(existing.collection, existing.key, removedOptions)) {
    res.status(409).json({ error: "Remove this filter from its content before removing options." });
    return;
  }
  const actor = actorFromResponse(res);
  const [filter] = await db.update(libraryFiltersTable).set({
    label: parsed.data.label,
    options: parsed.data.options,
    updatedBy: actor.userId,
    updatedAt: new Date(),
  }).where(eq(libraryFiltersTable.id, existing.id)).returning();
  await writeAuditLog({
    actor, action: "updated", resourceType: "library_filter", resourceId: filter.id,
    details: { changedFields: ["label", "options"] },
  });
  res.json(filter);
});

router.delete("/admin/library/filters/:id", requireModuleAccess("cms", "write"), async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid library filter." });
    return;
  }
  const [existing] = await db.select().from(libraryFiltersTable).where(eq(libraryFiltersTable.id, id.data));
  if (!existing) {
    res.status(404).json({ error: "Library filter not found." });
    return;
  }
  if (existing.isBuiltIn) {
    res.status(403).json({ error: "The State filter cannot be deleted." });
    return;
  }
  if (await getFilterValuesInUse(existing.collection, existing.key)) {
    res.status(409).json({ error: "Remove this filter from its content before deleting it." });
    return;
  }
  const actor = actorFromResponse(res);
  await db.delete(libraryFiltersTable).where(eq(libraryFiltersTable.id, existing.id));
  await writeAuditLog({
    actor, action: "deleted", resourceType: "library_filter", resourceId: existing.id,
    details: { collection: existing.collection, label: existing.label },
  });
  res.status(204).end();
});

export default router;
