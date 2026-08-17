import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { verifyEvidence } from "@/lib/services/evidence";

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "VERIFY");
    const evidence = await verifyEvidence(params.id, session.staffId);
    return apiSuccess(evidence, "Evidence verified.");
  });
}
