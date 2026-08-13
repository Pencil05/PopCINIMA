import { getDb } from "@/db";
import { auditLogs } from "@/db/schema";

export async function recordAudit(input: {
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  outcome: "SUCCESS" | "DENIED" | "FAILURE";
  metadata?: Record<string, string | number | boolean>;
  requestId?: string | null;
}): Promise<void> {
  await getDb()
    .insert(auditLogs)
    .values({
      id: crypto.randomUUID(),
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      outcome: input.outcome,
      metadataJson: JSON.stringify(input.metadata ?? {}),
      requestId: input.requestId ?? null,
    });
}
