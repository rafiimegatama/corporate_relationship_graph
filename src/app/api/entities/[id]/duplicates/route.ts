import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { findEntity, findPossibleDuplicates } from "@/lib/services/entity";

// Human-reviewed suggestions only (Section 22) — the UI presents these as
// "Review / Merge / Keep Separate", never auto-merges.
export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const entity = await findEntity(params.id);
    const suggestions = await findPossibleDuplicates(entity.displayName, entity.id);
    return apiSuccess(suggestions);
  });
}
