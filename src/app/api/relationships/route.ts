import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { createRelationship, findRelationships } from "@/lib/services/relationship";
import { requireRelationshipType, requireDate, optionalDate, optionalOwnershipPercentage, requireString, optionalString } from "@/lib/validators";
import type { RelationshipType, RelationshipStatus } from "@/lib/enums";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const asOfDateParam = searchParams.get("asOfDate");
    const result = await findRelationships({
      entityId: searchParams.get("entityId") ?? undefined,
      relationshipType: (searchParams.get("relationshipType") as RelationshipType) ?? undefined,
      status: (searchParams.get("status") as RelationshipStatus) ?? undefined,
      asOfDate: asOfDateParam ? new Date(asOfDateParam) : undefined,
      includeHistory: searchParams.get("includeHistory") === "true",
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
    const relationship = await createRelationship(
      {
        sourceEntityId: requireString(body.sourceEntityId, "sourceEntityId"),
        targetEntityId: requireString(body.targetEntityId, "targetEntityId"),
        relationshipType: requireRelationshipType(body.relationshipType),
        ownershipPercentage: optionalOwnershipPercentage(body.ownershipPercentage),
        effectiveFrom: requireDate(body.effectiveFrom, "effectiveFrom"),
        effectiveTo: optionalDate(body.effectiveTo, "effectiveTo"),
        notes: optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(relationship, "Relationship created.", 201);
  });
}
