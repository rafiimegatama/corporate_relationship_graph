import { apiSuccess, withApiHandler, ApiError } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { findRelationshipPath } from "@/lib/services/graph";

// Generic "how is X connected to Y" search (Section 17) — walks any
// relationship type, either direction. For an ownership-specific chain
// (percentages multiplied along SHAREHOLDER_OF edges only), use
// GET /api/entities/:id/ownership?sourceEntityId=... instead.
export async function GET(request: Request) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const source = searchParams.get("source");
    const target = searchParams.get("target");
    if (!source || !target) throw new ApiError("VALIDATION_ERROR", "source and target query params are required.");

    const asOfDateParam = searchParams.get("asOfDate");
    const result = await findRelationshipPath(source, target, {
      asOfDate: asOfDateParam ? new Date(asOfDateParam) : undefined,
      depth: searchParams.get("depth") ? parseInt(searchParams.get("depth")!, 10) : undefined,
    });
    return apiSuccess(result);
  });
}
