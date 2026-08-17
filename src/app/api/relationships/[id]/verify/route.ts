import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { verifyRelationship } from "@/lib/services/relationship";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  return withApiHandler(async () => {
    const session = getCurrentSession(request);
    requirePermission(session, "VERIFY");
    const relationship = await verifyRelationship(params.id, session.staffId);
    return apiSuccess(relationship, "Relationship verified.");
  });
}
