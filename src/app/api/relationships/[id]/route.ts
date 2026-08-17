import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { getRelationship, updateRelationship } from "@/lib/services/relationship";
import { optionalDate, optionalOwnershipPercentage, optionalString } from "@/lib/validators";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const relationship = await getRelationship(params.id);
    return apiSuccess(relationship);
  });
}

export async function PATCH(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "EDIT");

    const body = await request.json();
    const relationship = await updateRelationship(
      params.id,
      {
        ownershipPercentage: body.ownershipPercentage === null ? null : optionalOwnershipPercentage(body.ownershipPercentage),
        effectiveFrom: body.effectiveFrom !== undefined ? optionalDate(body.effectiveFrom, "effectiveFrom") : undefined,
        effectiveTo: body.effectiveTo === null ? null : optionalDate(body.effectiveTo, "effectiveTo"),
        notes: body.notes === null ? null : optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(relationship, "Relationship updated.");
  });
}
