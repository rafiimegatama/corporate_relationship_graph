import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { supersedeRelationship } from "@/lib/services/relationship";
import { requireDate, optionalOwnershipPercentage, optionalString } from "@/lib/validators";

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "SUPERSEDE");
    const body = await request.json();
    const result = await supersedeRelationship(
      params.id,
      {
        ownershipPercentage: optionalOwnershipPercentage(body.ownershipPercentage),
        effectiveFrom: requireDate(body.effectiveFrom, "effectiveFrom"),
        notes: optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(result, "Relationship superseded.", 201);
  });
}
