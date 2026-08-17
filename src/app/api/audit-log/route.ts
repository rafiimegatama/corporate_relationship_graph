import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { AUDIT_ENTITY_TYPES, type AuditEntityType } from "@/lib/enums";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType") as AuditEntityType | null;
    const entityId = searchParams.get("entityId") ?? undefined;
    const limit = Math.min(searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 100, 500);
    const offset = searchParams.get("offset") ? parseInt(searchParams.get("offset")!, 10) : 0;

    const where = {
      entityType: entityType && AUDIT_ENTITY_TYPES.includes(entityType) ? entityType : undefined,
      entityId,
    };
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ where, orderBy: { occurredAt: "desc" }, take: limit, skip: offset }),
      prisma.auditLog.count({ where }),
    ]);
    return apiSuccess({ items, total, limit, offset });
  });
}
