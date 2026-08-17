import { apiSuccess, withApiHandler, ApiError } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { mergeEntities } from "@/lib/services/merge";

// params.id is the entity being merged AWAY; body.survivingEntityId is the
// canonical entity it merges into. MERGE is its own permission tier
// (ADMIN-only) — higher consequence than ordinary EDIT (Section 24).
export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "MERGE");

    const body = await request.json();
    const survivingEntityId = body.survivingEntityId;
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!survivingEntityId) throw new ApiError("VALIDATION_ERROR", "survivingEntityId is required.");
    if (!reason) throw new ApiError("VALIDATION_ERROR", "A reason is required to merge entities.");

    const result = await mergeEntities(survivingEntityId, params.id, reason, session.staffId);
    return apiSuccess(result, "Entities merged.");
  });
}
