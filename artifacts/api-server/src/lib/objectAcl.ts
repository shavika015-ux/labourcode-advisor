import type { Readable } from 'stream';
import { clerkClient } from '@clerk/express';
import { db, portalRecordsTable } from '@workspace/db';
import { eq } from 'drizzle-orm';

const ACL_POLICY_METADATA_KEY = 'custom:aclPolicy';

export interface StorageObjectMetadata {
  contentType?: string;
  size?: number;
  metadata?: Record<string, string>;
}

export interface StorageObject {
  readonly bucketName: string;
  readonly name: string;
  exists(): Promise<boolean>;
  getMetadata(): Promise<StorageObjectMetadata>;
  setMetadata(metadata: Record<string, string>): Promise<void>;
  createReadStream(): Readable;
}

// Can be flexibly defined according to the use case.
//
// Examples:
// - USER_LIST: the users from a list stored in the database;
// - EMAIL_DOMAIN: the users whose email is in a specific domain;
// - GROUP_MEMBER: the users who are members of a specific group;
// - SUBSCRIBER: the users who are subscribers of a specific service / content
//   creator.
export enum ObjectAccessGroupType {
  CLIENT = 'CLIENT',
  STAFF = 'STAFF',
}

export interface ObjectAccessGroup {
  type: ObjectAccessGroupType;
  // The logic id that identifies qualified group members. Format depends on the
  // ObjectAccessGroupType — e.g. a user-list DB id, an email domain, a group id.
  id: string;
}

export enum ObjectPermission {
  READ = 'read',
  WRITE = 'write',
}

export interface ObjectAclRule {
  group: ObjectAccessGroup;
  permission: ObjectPermission;
}

// Stored as object custom metadata under "custom:aclPolicy" (JSON string).
export interface ObjectAclPolicy {
  owner: string;
  visibility: 'public' | 'private';
  aclRules?: Array<ObjectAclRule>;
}

function isPermissionAllowed(
  requested: ObjectPermission,
  granted: ObjectPermission,
): boolean {
  if (requested === ObjectPermission.READ) {
    return [ObjectPermission.READ, ObjectPermission.WRITE].includes(granted);
  }
  return granted === ObjectPermission.WRITE;
}

abstract class BaseObjectAccessGroup implements ObjectAccessGroup {
  constructor(
    public readonly type: ObjectAccessGroupType,
    public readonly id: string,
  ) {}

  public abstract hasMember(userId: string): Promise<boolean>;
}

function createObjectAccessGroup(
  group: ObjectAccessGroup,
): BaseObjectAccessGroup {
  switch (group.type) {
    case ObjectAccessGroupType.CLIENT:
      return new ClientAccessGroup(group.type, group.id);
    case ObjectAccessGroupType.STAFF:
      return new StaffAccessGroup(group.type, group.id);
    default:
      throw new Error(`Unknown access group type: ${group.type}`);
  }
}

class ClientAccessGroup extends BaseObjectAccessGroup {
  public async hasMember(userId: string): Promise<boolean> {
    try {
      const user = await clerkClient.users.getUser(userId);
      if (user.banned) return false;
      const metadata = user.publicMetadata as Record<string, unknown>;
      const assignedClientIds = Array.isArray(metadata.assignedClientIds)
        ? metadata.assignedClientIds.filter((value): value is string => typeof value === 'string')
        : [];
      return ['client', 'client_user'].includes(String(metadata.role)) && assignedClientIds.includes(this.id);
    } catch {
      return false;
    }
  }
}

/** Managers and admins, plus the executive the ticket (the group id) is assigned to. */
class StaffAccessGroup extends BaseObjectAccessGroup {
  public async hasMember(userId: string): Promise<boolean> {
    try {
      const user = await clerkClient.users.getUser(userId);
      if (user.banned) return false;
      const role = String((user.publicMetadata as Record<string, unknown>).role);
      if (['owner', 'admin', 'super_admin', 'manager'].includes(role)) return true;
      if (role !== 'executive') return false;
      const [ticket] = await db
        .select({ assignedTo: portalRecordsTable.assignedTo })
        .from(portalRecordsTable)
        .where(eq(portalRecordsTable.id, Number(this.id)));
      return ticket?.assignedTo === userId;
    } catch {
      return false;
    }
  }
}
export async function setObjectAclPolicy(
  objectFile: StorageObject,
  aclPolicy: ObjectAclPolicy,
): Promise<void> {
  const exists = await objectFile.exists();
  if (!exists) {
    throw new Error(`Object not found: ${objectFile.name}`);
  }

  await objectFile.setMetadata({
    [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy),
  });
}

export async function getObjectAclPolicy(
  objectFile: StorageObject,
): Promise<ObjectAclPolicy | null> {
  const metadata = await objectFile.getMetadata();
  const aclPolicy = metadata.metadata?.[ACL_POLICY_METADATA_KEY];
  if (!aclPolicy) {
    return null;
  }
  return JSON.parse(aclPolicy);
}

export async function canAccessObject({
  userId,
  objectFile,
  requestedPermission,
}: {
  userId?: string;
  objectFile: StorageObject;
  requestedPermission: ObjectPermission;
}): Promise<boolean> {
  const aclPolicy = await getObjectAclPolicy(objectFile);
  if (!aclPolicy) {
    return false;
  }

  if (
    aclPolicy.visibility === 'public' &&
    requestedPermission === ObjectPermission.READ
  ) {
    return true;
  }

  if (!userId) {
    return false;
  }

  if (aclPolicy.owner === userId) {
    return true;
  }

  for (const rule of aclPolicy.aclRules || []) {
    const accessGroup = createObjectAccessGroup(rule.group);
    if (
      (await accessGroup.hasMember(userId)) &&
      isPermissionAllowed(requestedPermission, rule.permission)
    ) {
      return true;
    }
  }

  return false;
}
