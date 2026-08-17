import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { markUnderReview } from "@/lib/services/relationship";

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "VERIFY");
    const relationship = await markUnderReview(params.id, session.staffId);
    return apiSuccess(relationship, "Marked under review.");
  });
}
