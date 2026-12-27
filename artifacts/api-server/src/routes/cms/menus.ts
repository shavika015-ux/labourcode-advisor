import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import {
  ListCmsMenusResponse,
  PublishCmsMenuParams,
  PublishCmsMenuResponse,
  UpdateCmsMenuBody,
  UpdateCmsMenuParams,
  UpdateCmsMenuResponse,
} from "@workspace/api-zod";
import { cmsMenusTable, db, type CmsMenuItem } from "@workspace/db";
import { actorFromResponse, requireModuleAccess } from "../../lib/adminAccess";
import { writeAuditLog } from "../../lib/auditLog";

const router: IRouter = Router();

function item(
  id: string,
  label: string,
  path: string | null,
  position: number,
  parentId: string | null = null,
  kind: CmsMenuItem["kind"] = "link",
): CmsMenuItem {
  return { id, parentId, label, path, position, kind, opensNewTab: false };
}

type Node = [label: string, path: string | null, children?: Node[], kind?: CmsMenuItem["kind"]];

function flatten(prefix: string, nodes: Node[], parentId: string | null = null): CmsMenuItem[] {
  return nodes.flatMap(([label, path, children, kind], position) => {
    const id = `${parentId ?? prefix}-${position}`;
    return [
      item(id, label, path, position, parentId, kind ?? (children ? "dropdown" : "link")),
      ...flatten(prefix, children ?? [], id),
    ];
  });
}

const service = (slug: string) => `/services/${slug}`;
const states = ["Maharashtra", "Karnataka", "Gujarat", "Haryana", "Delhi"];
const serviceLinks: [string, string][] = [
  ["Labour Code implementation", service("labour-code-implementation")],
  ["Compliance management", service("compliance-management")],
  ["Labour law audit", service("labour-law-audit")],
  ["HR policy & handbook", service("hr-policy-handbook")],
  ["PoSH compliance", service("posh-compliance")],
  ["Registers & annual returns", service("registers-annual-returns")],
  ["Labour law training", service("labour-law-training")],
  ["EPF & ESIC registration", service("epf-esic-registration")],
  ["Shops & Establishment", service("shops-establishment")],
  ["Contractor (CLRA) licence", service("contractor-clra-licence")],
  ["Factory licence", service("factory-licence")],
  ["PT & LWF", service("pt-lwf")],
  ["BOCW registration", service("bocw-registration")],
  ["Trade licence", service("trade-licence")],
  ["Payroll outsourcing", service("payroll-outsourcing")],
  ["Employer of Record", "/employer-of-record"],
  ["Contractor compliance", service("contractor-compliance")],
  ["Notice & inspection support", service("notice-inspection-support")],
  ["Contract staffing", service("contract-staffing")],
  ["Employee onboarding & exit", service("employee-onboarding-exit")],
  ["Attendance & leave management", service("attendance-leave-management")],
];
const toolLink = (name: string): Node => [name, `/resources/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`];
const toolNodes: Node[] = [
  ["HR calculators", "/resources#hr-calculators", ["Gratuity", "CTC & salary structure", "PF & ESI contribution", "In-hand salary", "Bonus", "Leave encashment"].map(toolLink)],
  ["Minimum wages", "/resources#minimum-wages", ["State-wise minimum wages", "Minimum wage checker", "Compare states", "Rate revision alerts"].map(toolLink)],
  ["E-library", "/resources#e-library", ["Acts & Rules", "Statutory forms & registers", "PT & LWF rates", "Holiday list", "Compliance calendar", "Govt. notifications"].map(toolLink)],
];
const guideNodes: Node[] = [
  ["Overview of the four Codes", "/new-labour-codes#four-codes"],
  ["Key changes for employers", "/new-labour-codes#key-changes"],
  ["Salary restructuring (50% rule)", "/new-labour-codes#salary-guide"],
  ["Labour Code FAQs", "/new-labour-codes#faqs"],
  ["Implementation service", service("labour-code-implementation")],
];
const aboutNodes: Node[] = [
  ["About us", "/about"],
  ["Leadership & team", "/about#team"],
  ["Why Labour Code Advisor", "/about#why"],
  ["Clients & testimonials", "/#clients"],
  ["Partner network", "/about#partners"],
  ["Careers", "/careers"],
];
const moreNodes: Node[] = [
  ["Employer of Record", "/employer-of-record"],
  ["Foreign subsidiaries", "/foreign-subsidiaries"],
];

const defaultMenus: Record<"header" | "footer" | "mobile", CmsMenuItem[]> = {
  header: flatten("header", [
    ["Services", "/services", serviceLinks.map(([label, path]): Node => [label, path, states.map((state): Node => [state, `${path}?state=${state}`])]), "mega_menu"],
    ["New Labour Codes", "/new-labour-codes", [
      ["Code on Wages", "/new-labour-codes#code-on-wages"],
      ["Social Security Code", "/new-labour-codes#social-security-code"],
      ["Industrial Relations Code", "/new-labour-codes#industrial-relations-code"],
      ["OSH Code", "/new-labour-codes#osh-code"],
      ...guideNodes,
    ], "mega_menu"],
    ["Resources", "/resources", toolNodes, "mega_menu"],
    ["Insights", "/insights"],
    ["About", "/about", aboutNodes, "mega_menu"],
    ["More", null, moreNodes],
    ["Contact", "/contact"],
  ]),
  footer: flatten("footer", [
    ["Services", null, [
      ["Labour Code implementation", service("labour-code-implementation")],
      ["Compliance management", service("compliance-management")],
      ["Payroll outsourcing", service("payroll-outsourcing")],
      ["Employer of Record", "/employer-of-record"],
      ["Audit & due diligence", service("labour-law-audit")],
      ["PoSH compliance", service("posh-compliance")],
      ["All services →", "/services"],
    ]],
    ["Company", null, [
      ["About & team", "/about"],
      ["Partner network", "/about#partners"],
      ["Insights", "/insights"],
      ["Resources", "/resources"],
      ["Contact", "/contact"],
      ["Client login", "/sign-in?role=client"],
      ["Staff login", "/sign-in?role=staff"],
    ]],
  ]),
  mobile: flatten("mobile", [
    ["Services", "/services", [
      ["Labour Code implementation", service("labour-code-implementation")],
      ["Compliance management", service("compliance-management")],
      ["Payroll outsourcing", service("payroll-outsourcing")],
      ["Employer of Record", "/employer-of-record"],
      ["All 21 services →", "/services"],
    ]],
    ["New Labour Codes", "/new-labour-codes", guideNodes],
    ["Resources", "/resources", [
      ...toolNodes.map(([label, path]): Node => [label, path]),
      ["All free HR tools →", "/resources"],
    ]],
    ["Insights", "/insights"],
    ["About", "/about", aboutNodes],
    ["More", null, moreNodes],
    ["Contact", "/contact"],
  ]),
};

/** Seeds the menus, and keeps menus no person has edited in step with the current defaults. */
export async function ensureDefaultMenus(): Promise<void> {
  for (const placement of ["header", "footer", "mobile"] as const) {
    const items = defaultMenus[placement];
    const values = {
      items,
      publishedItems: items,
      status: "published" as const,
      publishedAt: new Date(),
      updatedBy: "system",
    };
    await db
      .insert(cmsMenusTable)
      .values({ placement, ...values })
      .onConflictDoUpdate({
        target: cmsMenusTable.placement,
        set: values,
        setWhere: sql`${cmsMenusTable.updatedBy} = 'system' AND ${cmsMenusTable.items} <> ${JSON.stringify(items)}::jsonb`,
      });
  }
}

function validMenuTree(items: CmsMenuItem[]): boolean {
  const byId = new Map(items.map((menuItem) => [menuItem.id, menuItem]));
  if (byId.size !== items.length) return false;
  for (const menuItem of items) {
    if (!menuItem.label.trim() || menuItem.label.length > 80) return false;
    if (
      menuItem.path !== null &&
      ((!menuItem.path.startsWith("/") || menuItem.path.startsWith("//")) &&
        !/^https:\/\//i.test(menuItem.path))
    ) {
      return false;
    }
    const visited = new Set<string>([menuItem.id]);
    let parentId = menuItem.parentId;
    let depth = 1;
    while (parentId) {
      if (!byId.has(parentId) || visited.has(parentId)) return false;
      visited.add(parentId);
      depth += 1;
      if (depth > 5) return false;
      parentId = byId.get(parentId)?.parentId ?? null;
    }
  }
  return true;
}

router.get(
  "/admin/cms/menus",
  requireModuleAccess("cms"),
  async (_req, res): Promise<void> => {
    await ensureDefaultMenus();
    const rows = await db.select().from(cmsMenusTable);
    res.json(ListCmsMenusResponse.parse(rows));
  },
);

router.put(
  "/admin/cms/menus/:placement",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const params = UpdateCmsMenuParams.safeParse(req.params);
    const parsed = UpdateCmsMenuBody.safeParse(req.body);
    if (!params.success || !parsed.success || !validMenuTree(parsed.data.items)) {
      res.status(400).json({ error: "Check menu items, links, and nesting (maximum five levels)." });
      return;
    }

    await ensureDefaultMenus();
    const actor = actorFromResponse(res);
    const [menu] = await db
      .update(cmsMenusTable)
      .set({
        items: parsed.data.items,
        status: "draft",
        updatedBy: actor.userId,
        updatedAt: new Date(),
      })
      .where(eq(cmsMenusTable.placement, params.data.placement))
      .returning();
    await writeAuditLog({
      actor,
      action: "saved_draft",
      resourceType: "cms_menu",
      resourceId: menu.placement,
      details: { itemCount: menu.items.length },
    });
    res.json(UpdateCmsMenuResponse.parse(menu));
  },
);

router.post(
  "/admin/cms/menus/:placement/publish",
  requireModuleAccess("cms", "write"),
  async (req, res): Promise<void> => {
    const params = PublishCmsMenuParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid menu placement." });
      return;
    }
    await ensureDefaultMenus();
    const [existing] = await db
      .select()
      .from(cmsMenusTable)
      .where(eq(cmsMenusTable.placement, params.data.placement));
    if (!existing) {
      res.status(404).json({ error: "Menu not found." });
      return;
    }
    const actor = actorFromResponse(res);
    const [menu] = await db
      .update(cmsMenusTable)
      .set({
        publishedItems: existing.items,
        status: "published",
        publishedAt: new Date(),
        updatedBy: actor.userId,
        updatedAt: new Date(),
      })
      .where(eq(cmsMenusTable.id, existing.id))
      .returning();
    await writeAuditLog({
      actor,
      action: "published",
      resourceType: "cms_menu",
      resourceId: menu.placement,
      details: { itemCount: menu.publishedItems.length },
    });
    res.json(PublishCmsMenuResponse.parse(menu));
  },
);

export default router;
