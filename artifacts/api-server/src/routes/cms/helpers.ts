import { eq } from "drizzle-orm";
import { cmsPagesTable, db, type CmsPage } from "@workspace/db";

export async function materializeScheduledPage(page: CmsPage): Promise<CmsPage> {
  if (
    page.status !== "scheduled" ||
    !page.scheduledAt ||
    page.scheduledAt.getTime() > Date.now() ||
    !page.scheduledContent
  ) {
    return page;
  }

  const [published] = await db
    .update(cmsPagesTable)
    .set({
      status: "published",
      publishedAt: page.scheduledAt,
      publishedContent: page.scheduledContent,
      scheduledAt: null,
      scheduledContent: null,
      updatedAt: new Date(),
    })
    .where(eq(cmsPagesTable.id, page.id))
    .returning();

  return published ?? page;
}
