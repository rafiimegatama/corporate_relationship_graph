import type { Prisma, PrismaClient } from "@prisma/client";
import type { AuditAction, AuditEntityType } from "../enums";

type Tx = Prisma.TransactionClient | PrismaClient;

// The ONE audit mechanism in this repo (CLAUDE.md §5.6). Every material
// mutation calls this inside the same transaction as the mutation itself,
// so there is never a window where one exists without the other. The
// audit_log table itself is append-only at the DB level (trigger in the
// init migration) — this function is the only way rows get written.
export async function writeAuditLog(
  tx: Tx,
  params: {
    entityType: AuditEntityType;
    entityId: string;
    action: AuditAction;
    userId: string;
    previousValue?: unknown;
    newValue?: unknown;
    reason?: string;
  }
) {
  await tx.auditLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      userId: params.userId,
      previousValue: params.previousValue as Prisma.InputJsonValue | undefined,
      newValue: params.newValue as Prisma.InputJsonValue | undefined,
      reason: params.reason,
    },
  });
}
