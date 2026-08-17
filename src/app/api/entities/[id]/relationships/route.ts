import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { findRelationships } from "@/lib/services/relationship";
import type { RelationshipType, RelationshipStatus } from "@/lib/enums";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const asOfDateParam = searchParams.get("asOfDate");
    const result = await findRelationships({
      entityId: params.id,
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
