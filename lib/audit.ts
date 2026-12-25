import { auditLog } from "@/lib/db/schema";
import type { Database } from "@/lib/db";

type AuditWriter = Pick<Database, "insert">;

export async function writeAudit(
  db: AuditWriter,
  input: {
    actorId: string;
    action: string;
    entity: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
  },
) {
  await db.insert(auditLog).values({
    actorId: input.actorId,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    before: input.before ?? null,
    after: input.after ?? null,
  });
}
