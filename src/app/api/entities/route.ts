import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { createEntity, searchEntities } from "@/lib/services/entity";
import { requireString, requireEntityType, optionalString } from "@/lib/validators";
import { ENTITY_TYPES, ENTITY_STATUSES, type EntityStatus, type EntityType } from "@/lib/enums";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType") as EntityType | null;
    const status = searchParams.get("status") as EntityStatus | null;
    if (entityType && !ENTITY_TYPES.includes(entityType)) {
      return apiSuccess({ items: [], total: 0, limit: 0, offset: 0 }, "Invalid entityType filter ignored; returning nothing.");
    }
    const result = await searchEntities({
      search: searchParams.get("search") ?? undefined,
      entityType: entityType ?? undefined,
      status: status && ENTITY_STATUSES.includes(status) ? status : undefined,
      limit: searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : undefined,
      offset: searchParams.get("offset") ? parseInt(searchParams.get("offset")!, 10) : undefined,
    });
    return apiSuccess(result);
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = getCurrentSession(request);
    requirePermission(session, "CREATE");

    const body = await request.json();
    const entity = await createEntity(
      {
        entityType: requireEntityType(body.entityType),
        displayName: requireString(body.displayName, "displayName"),
        legalName: optionalString(body.legalName),
        identityNumber: optionalString(body.identityNumber),
        externalSystem: optionalString(body.externalSystem),
        externalEntityId: optionalString(body.externalEntityId),
        externalUrl: optionalString(body.externalUrl),
        notes: optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(entity, "Entity created.", 201);
  });
}
