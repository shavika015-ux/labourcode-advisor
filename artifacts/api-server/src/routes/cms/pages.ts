import { Router, type IRouter } from "express";
import { and, desc, eq, ne, or } from "drizzle-orm";
import {
  CreateCmsPageBody,
  CreateCmsPageResponse,
  DeleteCmsPageParams,
  GetCmsPageParams,
  GetCmsPageResponse,
  ListCmsPageRevisionsParams,
  ListCmsPageRevisionsResponse,
  ListCmsPagesQueryParams,
  ListCmsPagesResponse,
  PublishCmsPageBody,
  PublishCmsPageParams,
  PublishCmsPageResponse,
  UpdateCmsPageBody,
  UpdateCmsPageParams,
  UpdateCmsPageResponse,
} from "@workspace/api-zod";
import {
  cmsPageRevisionsTable,
  cmsPagesTable,
  db,
} from "@workspace/db";
import { actorFromResponse, requireModuleAccess } from "../../lib/adminAccess";
import { writeAuditLog } from "../../lib/auditLog";
import { materializeScheduledPage } from "./helpers";

const router: IRouter = Router();
const reservedPathPrefixes = ["/api", "/assets", "/sign-in", "/sign-up", "/portal"];

const existingSitePages = [
  { path: "/", slug: "home", title: "Home", template: "home" },
  { path: "/services", slug: "services", title: "Services", template: "service-index" },
  { path: "/new-labour-codes", slug: "new-labour-codes", title: "New Labour Codes", template: "landing" },
  { path: "/services/labour-code-implementation", slug: "labour-code-implementation", title: "Labour Code implementation", template: "service" },
  { path: "/services/compliance-management", slug: "compliance-management", title: "Compliance management", template: "service" },
  { path: "/services/labour-law-audit", slug: "labour-law-audit", title: "Labour law audit", template: "service" },
  { path: "/services/hr-policy-handbook", slug: "hr-policy-handbook", title: "HR policy & handbook", template: "service" },
  { path: "/services/posh-compliance", slug: "posh-compliance", title: "PoSH compliance", template: "service" },
  { path: "/services/registers-annual-returns", slug: "registers-annual-returns", title: "Registers & annual returns", template: "service" },
  { path: "/services/labour-law-training", slug: "labour-law-training", title: "Labour law training", template: "service" },
  { path: "/services/epf-esic-registration", slug: "epf-esic-registration", title: "EPF & ESIC registration", template: "service" },
  { path: "/services/shops-establishment", slug: "shops-establishment", title: "Shops & Establishment", template: "service" },
  { path: "/services/contractor-clra-licence", slug: "contractor-clra-licence", title: "Contractor (CLRA) licence", template: "service" },
  { path: "/services/factory-licence", slug: "factory-licence", title: "Factory licence", template: "service" },
  { path: "/services/pt-lwf", slug: "pt-lwf", title: "PT & LWF", template: "service" },
  { path: "/services/bocw-registration", slug: "bocw-registration", title: "BOCW registration", template: "service" },
  { path: "/services/trade-licence", slug: "trade-licence", title: "Trade licence", template: "service" },
  { path: "/services/payroll-outsourcing", slug: "payroll-outsourcing", title: "Payroll outsourcing", template: "service" },
  { path: "/services/contractor-compliance", slug: "contractor-compliance", title: "Contractor compliance", template: "service" },
  { path: "/services/notice-inspection-support", slug: "notice-inspection-support", title: "Notice & inspection support", template: "service" },
  { path: "/services/contract-staffing", slug: "contract-staffing", title: "Contract staffing", template: "service" },
  { path: "/services/employee-onboarding-exit", slug: "employee-onboarding-exit", title: "Employee onboarding & exit", template: "service" },
  { path: "/services/attendance-leave-management", slug: "attendance-leave-management", title: "Attendance & leave management", template: "service" },
  { path: "/employer-of-record", slug: "employer-of-record", title: "Employer of Record", template: "landing" },
  { path: "/foreign-subsidiaries", slug: "foreign-subsidiaries", title: "Foreign subsidiaries", template: "landing" },
  { path: "/about", slug: "about", title: "About", template: "company" },
  { path: "/contact", slug: "contact", title: "Contact", template: "contact" },
  { path: "/resources", slug: "resources", title: "Resources", template: "resource-index" },
  { path: "/insights", slug: "insights", title: "Insights", template: "article-index" },
  { path: "/careers", slug: "careers", title: "Careers", template: "company" },
  { path: "/buy", slug: "buy", title: "Buy a package (checkout)", template: "checkout" },
  { path: "/insights/50-percent-wage-rule", slug: "50-percent-wage-rule", title: "The 50% wage rule", template: "article", category: "insight" },
];

async function ensureExistingSitePages(): Promise<void> {
  await db
    .insert(cmsPagesTable)
    .values(
      existingSitePages.map((page) => ({
        ...page,
        menuLabel: page.title,
        category: page.category ?? (page.template === "service" ? "service" : "Existing website"),
        intro: null,
        status: "published",
        settings: { source: "existing_site" },
        sections: [],
        publishedContent: null,
        scheduledContent: null,
        publishedAt: new Date(),
        createdBy: "system",
        updatedBy: "system",
      })),
    )
    .onConflictDoNothing();
}

function normalizePath(value: string): string | null {
  const trimmed = value.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    /[?#\\\s]/.test(trimmed) ||
    trimmed.length > 240
  ) {
    return null;
  }
  return trimmed === "/" ? "/" : trimmed.replace(/\/+$/, "");
}

function isReservedPath(path: string): boolean {
  return reservedPathPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function validSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function containsContent(value: unknown): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.some(containsContent);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some(containsContent);
  }
  return false;
}

function hasRenderablePageContent(page: typeof cmsPagesTable.$inferSelect): boolean {
  return Boolean(page.intro?.trim()) ||
    page.sections.some((section) => section.enabled && containsContent(section.content));
}

function snapshotOf(page: typeof cmsPagesTable.$inferSelect): Record<string, unknown> {
  return {
    path: page.path,
    slug: page.slug,
    title: page.title,
    menuLabel: page.menuLabel,
    category: page.category,
    intro: page.intro,
    status: page.status,
    template: page.template,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    schemaType: page.schemaType,
    settings: page.settings,
    sections: page.sections,
    scheduledAt: page.scheduledAt?.toISOString() ?? null,
    publishedAt: page.publishedAt?.toISOString() ?? null,
    version: page.version,
  };
}

async function saveRevision(
  pageId: number,
  version: number,
  snapshot: Record<string, unknown>,
  editorId: string,
) {
  await db.insert(cmsPageRevisionsTable).values({
    pageId,
    version,
    snapshot,
    editedBy: editorId,
  });
}

async function isDuplicate(
  path: string,
  slug: string,
  excludingId?: number,
): Promise<boolean> {
  const conditions = [or(eq(cmsPagesTable.path, path), eq(cmsPagesTable.slug, slug))!];
  if (excludingId !== undefined) conditions.push(ne(cmsPagesTable.id, excludingId));
  const [match] = await db
    .select({ id: cmsPagesTable.id })
    .from(cmsPagesTable)
    .where(and(...conditions))
    .limit(1);
  return Boolean(match);
}

router.get(
  "/admin/cms/pages",
  requireModuleAccess("cms"),
  async (req, res): Promise<void> => {
    await ensureExistingSitePages();
    const query = ListCmsPagesQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid page filters." });
      return;
    }
    const selectedRows = await db
      .select()
      .from(cmsPagesTable)
      .orderBy(desc(cmsPagesTable.updatedAt));
    const materializedRows = await Promise.all(selectedRows.map(materializeScheduledPage));
    const search = query.data.search?.trim().toLocaleLowerCase();
    const rows = materializedRows.filter((page) => {
      if (query.data.status && page.status !== query.data.status) return false;
      if (
        search &&
        ![page.title, page.path, page.slug].some((value) =>
          value.toLocaleLowerCase().includes(search),
        )
      ) return false;
      return true;
    });
    res.json(ListCmsPagesResponse.parse(rows));
  },
);

router.post(
  "/admin/cms/pages",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const parsed = CreateCmsPageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check the page details." });
      return;
    }
    const path = normalizePath(parsed.data.path);
    const slug = parsed.data.slug.trim().toLowerCase();
    if (!path || isReservedPath(path) || !validSlug(slug)) {
      res.status(400).json({ error: "Use a valid page path and lowercase slug." });
      return;
    }
    if (await isDuplicate(path, slug)) {
      res.status(400).json({ error: "That page path or slug already exists." });
      return;
    }

    const actor = actorFromResponse(res);
    const [page] = await db
      .insert(cmsPagesTable)
      .values({
        ...parsed.data,
        path,
        slug,
        status: "draft",
        settings: parsed.data.settings ?? {},
        sections: parsed.data.sections ?? [],
        scheduledAt: parsed.data.scheduledAt ?? null,
        publishedContent: null,
        scheduledContent: null,
        createdBy: actor.userId,
        updatedBy: actor.userId,
      })
      .returning();
    await saveRevision(page.id, page.version, snapshotOf(page), actor.userId);
    await writeAuditLog({
      actor,
      action: "created",
      resourceType: "cms_page",
      resourceId: page.id,
      details: { path: page.path },
    });
    res.status(201).json(CreateCmsPageResponse.parse(page));
  },
);

router.get(
  "/admin/cms/pages/:id",
  requireModuleAccess("cms"),
  async (req, res): Promise<void> => {
    const params = GetCmsPageParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid page identifier." });
      return;
    }
    const [selectedPage] = await db
      .select()
      .from(cmsPagesTable)
      .where(eq(cmsPagesTable.id, params.data.id));
    const page = selectedPage ? await materializeScheduledPage(selectedPage) : undefined;
    if (!page) {
      res.status(404).json({ error: "Page not found." });
      return;
    }
    res.json(GetCmsPageResponse.parse(page));
  },
);

router.patch(
  "/admin/cms/pages/:id",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const params = UpdateCmsPageParams.safeParse(req.params);
    const parsed = UpdateCmsPageBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({ error: "Invalid page update." });
      return;
    }
    const [selectedExisting] = await db
      .select()
      .from(cmsPagesTable)
      .where(eq(cmsPagesTable.id, params.data.id));
    const existing = selectedExisting ? await materializeScheduledPage(selectedExisting) : undefined;
    if (!existing) {
      res.status(404).json({ error: "Page not found." });
      return;
    }

    const path = parsed.data.path === undefined ? existing.path : normalizePath(parsed.data.path);
    const slug = parsed.data.slug?.trim().toLowerCase() ?? existing.slug;
    if (!path || isReservedPath(path) || !validSlug(slug)) {
      res.status(400).json({ error: "Use a valid page path and lowercase slug." });
      return;
    }
    if (await isDuplicate(path, slug, existing.id)) {
      res.status(400).json({ error: "That page path or slug already exists." });
      return;
    }

    const actor = actorFromResponse(res);
    const [page] = await db
      .update(cmsPagesTable)
      .set({
        ...parsed.data,
        path,
        slug,
        status: "draft",
        scheduledAt: null,
        scheduledContent: null,
        updatedBy: actor.userId,
        version: existing.version + 1,
        updatedAt: new Date(),
      })
      .where(eq(cmsPagesTable.id, existing.id))
      .returning();
    await saveRevision(page.id, page.version, snapshotOf(page), actor.userId);
    await writeAuditLog({
      actor,
      action: "updated",
      resourceType: "cms_page",
      resourceId: page.id,
      details: { changedFields: Object.keys(parsed.data), version: page.version },
    });
    res.json(UpdateCmsPageResponse.parse(page));
  },
);

router.delete(
  "/admin/cms/pages/:id",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const params = DeleteCmsPageParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid page identifier." });
      return;
    }
    const [selectedPage] = await db
      .select()
      .from(cmsPagesTable)
      .where(eq(cmsPagesTable.id, params.data.id));
    const page = selectedPage ? await materializeScheduledPage(selectedPage) : undefined;
    if (!page) {
      res.status(404).json({ error: "Page not found." });
      return;
    }
    if (page.status !== "draft" || page.publishedContent) {
      res.status(400).json({ error: "Only pages that have never been published can be deleted." });
      return;
    }
    const actor = actorFromResponse(res);
    await db.delete(cmsPagesTable).where(eq(cmsPagesTable.id, page.id));
    await writeAuditLog({
      actor,
      action: "deleted",
      resourceType: "cms_page",
      resourceId: page.id,
      details: { path: page.path },
    });
    res.status(204).end();
  },
);

router.post(
  "/admin/cms/pages/:id/publish",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const params = PublishCmsPageParams.safeParse(req.params);
    const parsed = PublishCmsPageBody.safeParse(req.body ?? {});
    if (!params.success || !parsed.success) {
      res.status(400).json({ error: "Invalid publish request." });
      return;
    }
    const [selectedExisting] = await db
      .select()
      .from(cmsPagesTable)
      .where(eq(cmsPagesTable.id, params.data.id));
    const existing = selectedExisting ? await materializeScheduledPage(selectedExisting) : undefined;
    if (!existing) {
      res.status(404).json({ error: "Page not found." });
      return;
    }
    if (!hasRenderablePageContent(existing)) {
      res.status(400).json({ error: "Add an introduction or visible section content before publishing." });
      return;
    }
    const actor = actorFromResponse(res);
    const publishAt = parsed.data.publishAt ?? null;
    const scheduled = publishAt !== null && publishAt.getTime() > Date.now();
    const publicationTime = scheduled ? publishAt : new Date();
    const version = existing.version + 1;
    const publicationSnapshot = snapshotOf({
      ...existing,
      status: "published",
      scheduledAt: null,
      publishedAt: publicationTime,
      version,
    });
    const [page] = await db
      .update(cmsPagesTable)
      .set({
        status: scheduled ? "scheduled" : "published",
        scheduledAt: scheduled ? publishAt : null,
        publishedAt: scheduled ? existing.publishedAt : publicationTime,
        publishedContent: scheduled ? existing.publishedContent : publicationSnapshot,
        scheduledContent: scheduled ? publicationSnapshot : null,
        updatedBy: actor.userId,
        version,
        updatedAt: new Date(),
      })
      .where(eq(cmsPagesTable.id, existing.id))
      .returning();
    await saveRevision(page.id, page.version, snapshotOf(page), actor.userId);
    await writeAuditLog({
      actor,
      action: scheduled ? "scheduled" : "published",
      resourceType: "cms_page",
      resourceId: page.id,
      details: { path: page.path, scheduledAt: page.scheduledAt?.toISOString() ?? null },
    });
    res.json(PublishCmsPageResponse.parse(page));
  },
);

router.get(
  "/admin/cms/pages/:id/revisions",
  requireModuleAccess("cms"),
  async (req, res): Promise<void> => {
    const params = ListCmsPageRevisionsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid page identifier." });
      return;
    }
    const [page] = await db
      .select({ id: cmsPagesTable.id })
      .from(cmsPagesTable)
      .where(eq(cmsPagesTable.id, params.data.id));
    if (!page) {
      res.status(404).json({ error: "Page not found." });
      return;
    }
    const revisions = await db
      .select()
      .from(cmsPageRevisionsTable)
      .where(eq(cmsPageRevisionsTable.pageId, params.data.id))
      .orderBy(desc(cmsPageRevisionsTable.version));
    res.json(ListCmsPageRevisionsResponse.parse(revisions));
  },
);

export default router;
