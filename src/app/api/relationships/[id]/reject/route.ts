import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { rejectRelationship } from "@/lib/services/relationship";
import { requireString } from "@/lib/validators";

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "VERIFY");
    const body = await request.json();
    const relationship = await rejectRelationship(params.id, requireString(body.reason, "reason"), session.staffId);
    return apiSuccess(relationship, "Relationship rejected.");
  });
}
