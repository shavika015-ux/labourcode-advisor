import { Router, type IRouter, type Request, type Response } from "express";
import { clerkClient } from "@clerk/express";
import { and, eq } from "drizzle-orm";
import {
  AttachClientTicketFileBody,
  AttachClientTicketFileParams,
  AttachClientTicketFileResponse,
  CreateClientTicketAttachmentUploadUrlBody,
  CreateClientTicketAttachmentUploadUrlParams,
  CreateClientTicketAttachmentUploadUrlResponse,
  CreateClientTicketReplyBody,
  CreateClientTicketReplyParams,
  CreateClientTicketReplyResponse,
  ListClientPortalUsersResponse,
  ResolveClientTicketParams,
  ResolveClientTicketResponse,
} from "@workspace/api-zod";
import { db, portalRecordsTable } from "@workspace/db";
import {
  loadActor,
  recordBelongsToActor,
  type AppActor,
} from "../lib/adminAccess";
import {
  getObjectAclPolicy,
  ObjectAccessGroupType,
  ObjectPermission,
} from "../lib/objectAcl";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { writeAuditLog } from "../lib/auditLog";
import { toClientView } from "../lib/clientView";

const router: IRouter = Router();
const storage = new ObjectStorageService();
const maxAttachmentBytes = 20 * 1024 * 1024;
const allowedContentTypes = new Set([
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

async function getClientActor(
  req: Request,
  res: Response,
): Promise<AppActor | null> {
  const actor = await loadActor(req);
  if (!actor) {
    res.status(401).json({ error: "Sign in to continue." });
    return null;
  }
  if (actor.role !== "client_user" || actor.assignedClientIds.length === 0) {
    res.status(403).json({ error: "Client portal access is required." });
    return null;
  }
  return actor;
}

function parseId(raw: string | string[]): number | null {
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function getOwnedTicket(
  id: number,
  actor: AppActor,
  res: Response,
) {
  const [ticket] = await db
    .select()
    .from(portalRecordsTable)
    .where(and(eq(portalRecordsTable.id, id), eq(portalRecordsTable.kind, "ticket")));
  if (!ticket) {
    res.status(404).json({ error: "Ticket not found." });
    return null;
  }
  if (!recordBelongsToActor(actor, ticket, "ticket")) {
    res.status(403).json({ error: "This ticket is outside your client account." });
    return null;
  }
  return ticket;
}

router.get("/client-portal/users", async (req, res): Promise<void> => {
  const actor = await getClientActor(req, res);
  if (!actor) return;

  const clientIds = new Set(actor.assignedClientIds);
  const [users, invitations] = await Promise.all([
    clerkClient.users.getUserList({ limit: 100 }),
    clerkClient.invitations.getInvitationList({ limit: 100 }),
  ]);
  const assignedUsers = users.data
    .filter((user) => {
      if (user.banned) return false;
      const metadata = user.publicMetadata as Record<string, unknown>;
      const role = metadata.role;
      const assigned = Array.isArray(metadata.assignedClientIds)
        ? metadata.assignedClientIds.filter((value): value is string => typeof value === "string")
        : [];
      return (role === "client_user" || role === "client") &&
        assigned.some((id) => clientIds.has(id));
    })
    .map((user) => ({
      id: user.id,
      email: user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "",
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.primaryEmailAddress?.emailAddress || "Client user",
      status: "active" as const,
      isCurrentUser: user.id === actor.userId,
    }));

  const pendingInvitations = invitations.data
    .filter((invitation) => {
      if (invitation.status !== "pending") return false;
      const metadata = invitation.publicMetadata as Record<string, unknown>;
      const role = metadata.role;
      const assigned = Array.isArray(metadata.assignedClientIds)
        ? metadata.assignedClientIds.filter((value): value is string => typeof value === "string")
        : [];
      return (role === "client_user" || role === "client") &&
        assigned.some((id) => clientIds.has(id));
    })
    .map((invitation) => ({
      id: invitation.id,
      email: invitation.emailAddress,
      name: invitation.emailAddress,
      status: "invited" as const,
      isCurrentUser: false,
    }));

  res.json(ListClientPortalUsersResponse.parse([...assignedUsers, ...pendingInvitations]));
});

router.post("/client-portal/tickets/:id/replies", async (req, res): Promise<void> => {
  const params = CreateClientTicketReplyParams.safeParse(req.params);
  const parsed = CreateClientTicketReplyBody.safeParse(req.body);
  if (!params.success || !parsed.success || !parsed.data.body.trim()) {
    res.status(400).json({ error: "Enter a reply of up to 5,000 characters." });
    return;
  }
  const actor = await getClientActor(req, res);
  if (!actor) return;
  const existing = await getOwnedTicket(params.data.id, actor, res);
  if (!existing) return;
  if (["resolved", "closed"].includes(existing.status)) {
    res.status(409).json({ error: "Resolved tickets cannot receive new replies." });
    return;
  }

  const profile = await clerkClient.users.getUser(actor.userId);
  const author = [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    profile.primaryEmailAddress?.emailAddress || "Client user";
  const entry = {
    type: "reply",
    body: parsed.data.body.trim(),
    author,
    authorId: actor.userId,
    createdAt: new Date().toISOString(),
  };
  const updated = await db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(portalRecordsTable)
      .where(and(eq(portalRecordsTable.id, params.data.id), eq(portalRecordsTable.kind, "ticket")))
      .for("update");
    if (!ticket || !recordBelongsToActor(actor, ticket, "ticket")) return null;
    if (["resolved", "closed"].includes(ticket.status)) return null;
    const activity = Array.isArray(ticket.data.activity) ? ticket.data.activity : [];
    const [saved] = await tx
      .update(portalRecordsTable)
      .set({
        data: { ...ticket.data, activity: [...activity, entry] },
        status: ticket.status === "waiting_on_client" ? "in_progress" : ticket.status,
        updatedAt: new Date(),
      })
      .where(eq(portalRecordsTable.id, ticket.id))
      .returning();
    return saved;
  });
  if (!updated) {
    res.status(409).json({ error: "This ticket can no longer receive a reply." });
    return;
  }
  await writeAuditLog({
    actor,
    action: "replied",
    resourceType: "ticket",
    resourceId: updated.id,
    details: { channel: "client_portal" },
  });
  res.json(CreateClientTicketReplyResponse.parse(toClientView(updated)));
});

router.post("/client-portal/tickets/:id/resolve", async (req, res): Promise<void> => {
  const params = ResolveClientTicketParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ticket identifier." });
    return;
  }
  const actor = await getClientActor(req, res);
  if (!actor) return;
  const existing = await getOwnedTicket(params.data.id, actor, res);
  if (!existing) return;

  const updated = await db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(portalRecordsTable)
      .where(and(eq(portalRecordsTable.id, params.data.id), eq(portalRecordsTable.kind, "ticket")))
      .for("update");
    if (!ticket || !recordBelongsToActor(actor, ticket, "ticket")) return null;
    if (["resolved", "closed"].includes(ticket.status)) return ticket;
    const [saved] = await tx
      .update(portalRecordsTable)
      .set({ status: "resolved", updatedAt: new Date() })
      .where(eq(portalRecordsTable.id, ticket.id))
      .returning();
    return saved;
  });
  if (!updated) {
    res.status(404).json({ error: "Ticket not found." });
    return;
  }
  if (updated.status === "resolved" && existing.status !== "resolved") {
    await writeAuditLog({
      actor,
      action: "resolved",
      resourceType: "ticket",
      resourceId: updated.id,
      details: { channel: "client_portal" },
    });
  }
  res.json(ResolveClientTicketResponse.parse(toClientView(updated)));
});

router.post("/client-portal/tickets/:id/attachment-upload-url", async (req, res): Promise<void> => {
  const params = CreateClientTicketAttachmentUploadUrlParams.safeParse(req.params);
  const parsed = CreateClientTicketAttachmentUploadUrlBody.safeParse(req.body);
  if (!params.success || !parsed.success || parsed.data.size > maxAttachmentBytes) {
    res.status(400).json({ error: "Choose a PDF, Excel file, or image up to 20 MB." });
    return;
  }
  const actor = await getClientActor(req, res);
  if (!actor) return;
  const ticket = await getOwnedTicket(params.data.id, actor, res);
  if (!ticket) return;
  if (!allowedContentTypes.has(parsed.data.contentType)) {
    res.status(400).json({ error: "This file type is not supported." });
    return;
  }

  const uploadURL = await storage.getObjectEntityUploadURL();
  const objectPath = storage.normalizeObjectEntityPath(uploadURL);
  res.json(CreateClientTicketAttachmentUploadUrlResponse.parse({ uploadURL, objectPath }));
});

router.post("/client-portal/tickets/:id/attachments", async (req, res): Promise<void> => {
  const params = AttachClientTicketFileParams.safeParse(req.params);
  const parsed = AttachClientTicketFileBody.safeParse(req.body);
  if (!params.success || !parsed.success || parsed.data.size > maxAttachmentBytes) {
    res.status(400).json({ error: "Choose a PDF, Excel file, or image up to 20 MB." });
    return;
  }
  const actor = await getClientActor(req, res);
  if (!actor) return;
  const existing = await getOwnedTicket(params.data.id, actor, res);
  if (!existing) return;
  const objectPath = parsed.data.objectPath;
  if (!/^\/objects\/uploads\/[a-f0-9-]{36}$/i.test(objectPath)) {
    res.status(400).json({ error: "The uploaded file path is not valid." });
    return;
  }
  if (!allowedContentTypes.has(parsed.data.contentType)) {
    res.status(400).json({ error: "This file type is not supported." });
    return;
  }

  let file;
  try {
    file = await storage.getObjectEntityFile(objectPath);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "The uploaded file could not be found." });
      return;
    }
    throw error;
  }
  const metadata = await file.getMetadata();
  if (
    metadata.size !== parsed.data.size ||
    metadata.size === undefined ||
    metadata.size > maxAttachmentBytes ||
    metadata.contentType !== parsed.data.contentType
  ) {
    res.status(400).json({ error: "The uploaded file does not match its declared size or type." });
    return;
  }
  if (existing.clientId === null) {
    res.status(403).json({ error: "This ticket has no linked client account." });
    return;
  }

  const existingPolicy = await getObjectAclPolicy(file);
  if (existingPolicy && existingPolicy.owner !== actor.userId) {
    res.status(403).json({ error: "That file belongs to another upload." });
    return;
  }
  await storage.trySetObjectEntityAclPolicy(objectPath, {
    owner: actor.userId,
    visibility: "private",
    aclRules: [
      {
        group: { type: ObjectAccessGroupType.CLIENT, id: String(existing.clientId) },
        permission: ObjectPermission.READ,
      },
      {
        group: { type: ObjectAccessGroupType.STAFF, id: String(existing.id) },
        permission: ObjectPermission.READ,
      },
    ],
  });

  const attachment = {
    objectPath,
    name: parsed.data.name.replace(/[\\/\u0000-\u001f]/g, "_").trim(),
    size: metadata.size,
    contentType: metadata.contentType,
    uploadedBy: actor.userId,
    uploadedAt: new Date().toISOString(),
  };
  const updated = await db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(portalRecordsTable)
      .where(and(eq(portalRecordsTable.id, params.data.id), eq(portalRecordsTable.kind, "ticket")))
      .for("update");
    if (!ticket || !recordBelongsToActor(actor, ticket, "ticket")) return null;
    const attachments = Array.isArray(ticket.data.attachments) ? ticket.data.attachments : [];
    if (attachments.some((value) => value && typeof value === "object" &&
      "objectPath" in value && value.objectPath === objectPath)) return ticket;
    const [saved] = await tx
      .update(portalRecordsTable)
      .set({
        data: { ...ticket.data, attachments: [...attachments, attachment] },
        updatedAt: new Date(),
      })
      .where(eq(portalRecordsTable.id, ticket.id))
      .returning();
    return saved;
  });
  if (!updated) {
    res.status(403).json({ error: "This ticket is outside your client account." });
    return;
  }
  await writeAuditLog({
    actor,
    action: "attachment_added",
    resourceType: "ticket",
    resourceId: updated.id,
    details: { name: attachment.name, size: attachment.size },
  });
  res.json(AttachClientTicketFileResponse.parse(toClientView(updated)));
});

export default router;
