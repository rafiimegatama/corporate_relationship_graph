import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { rejectEvidence } from "@/lib/services/evidence";
import { requireString } from "@/lib/validators";

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "VERIFY");
    const body = await request.json();
    const evidence = await rejectEvidence(params.id, requireString(body.reason, "reason"), session.staffId);
    return apiSuccess(evidence, "Evidence rejected.");
  });
}
