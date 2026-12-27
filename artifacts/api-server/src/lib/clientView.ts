/** What a client account may see of a record. Staff-only notes must never leave the server. */
const clientFields: Record<string, string[]> = {
  ticket: ["message", "category", "priority", "activity", "attachments", "openedBy", "resolvedAt"],
  client: ["mainContact", "states", "employees", "relationshipManager", "relationshipManagerEmail", "relationshipManagerPhone", "compliance"],
};

export function toClientView<T extends { kind: string; data: Record<string, unknown>; assignedTo: string | null }>(record: T): T {
  const data: Record<string, unknown> = {};
  for (const key of clientFields[record.kind] ?? []) {
    if (record.data[key] !== undefined) data[key] = record.data[key];
  }
  if (Array.isArray(data.activity)) {
    data.activity = data.activity
      .filter((entry) => entry && typeof entry === "object" && (entry as { type?: unknown }).type === "reply")
      .map(({ type, body, author, createdAt, staff }: Record<string, unknown>) => ({ type, body, author, createdAt, staff: staff === true }));
  }
  return { ...record, data, assignedTo: null };
}
