import { portalRecordsTable } from "@workspace/db";
import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import {
  GetPublishedCmsMenuParams,
  GetPublishedCmsMenuResponse,
  GetPublishedCmsPageQueryParams,
  GetPublishedCmsPageResponse,
} from "@workspace/api-zod";
import { cmsMenusTable, cmsPagesTable, db } from "@workspace/db";
import { ensureDefaultMenus } from "./menus";
import { materializeScheduledPage } from "./helpers";

const router: IRouter = Router();

/** Active page redirects (same-site paths only). */
router.get("/cms/public/redirects", async (_req, res): Promise<void> => {
  const rows = await db.select().from(portalRecordsTable)
    .where(and(eq(portalRecordsTable.kind, "redirect"), eq(portalRecordsTable.status, "active")));
  res.json(rows
    .map((row) => ({ from: String(row.data.from ?? ""), to: String(row.data.to ?? "") }))
    .filter(({ from, to }) => [from, to].every((path) => path.startsWith("/") && !path.startsWith("//")) && from !== to));
});

router.get("/cms/public/pages", async (req, res): Promise<void> => {
  const query = GetPublishedCmsPageQueryParams.safeParse(req.query);
  if (!query.success || !query.data.path.startsWith("/") || query.data.path.startsWith("//")) {
    res.status(400).json({ error: "Invalid page path." });
    return;
  }
  const path = query.data.path === "/" ? "/" : query.data.path.replace(/\/+$/, "");
  const [selectedPage] = await db
    .select()
    .from(cmsPagesTable)
    .where(eq(cmsPagesTable.path, path));
  const page = selectedPage ? await materializeScheduledPage(selectedPage) : undefined;
  if (!page) {
    res.status(404).json({ error: "No published page at that path." });
    return;
  }
  const snapshot = page.publishedContent;
  if (!snapshot) {
    res.status(404).json({ error: "No published page at that path." });
    return;
  }
  res.json(
    GetPublishedCmsPageResponse.parse({
      ...page,
      ...snapshot,
      status: "published",
      scheduledAt: null,
    }),
  );
});

router.get(
  "/cms/public/menus/:placement",
  async (req, res): Promise<void> => {
    const params = GetPublishedCmsMenuParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid menu placement." });
      return;
    }
    await ensureDefaultMenus();
    const [menu] = await db
      .select()
      .from(cmsMenusTable)
      .where(eq(cmsMenusTable.placement, params.data.placement));
    if (!menu || menu.publishedItems.length === 0) {
      res.status(404).json({ error: "No published menu." });
      return;
    }
    res.json(
      GetPublishedCmsMenuResponse.parse({
        ...menu,
        items: menu.publishedItems,
      }),
    );
  },
);

export default router;
