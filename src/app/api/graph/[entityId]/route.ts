import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { getSubgraph } from "@/lib/services/graph";
import type { RelationshipType, RelationshipStatus } from "@/lib/enums";

function parseCsv<T extends string>(value: string | null): T[] | undefined {
  if (!value) return undefined;
  return value.split(",").map((v) => v.trim()) as T[];
}

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ entityId: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const asOfDateParam = searchParams.get("asOfDate");
    const result = await getSubgraph(params.entityId, {
      depth: searchParams.get("depth") ? parseInt(searchParams.get("depth")!, 10) : undefined,
      asOfDate: asOfDateParam ? new Date(asOfDateParam) : undefined,
      relationshipTypes: parseCsv<RelationshipType>(searchParams.get("relationshipTypes")),
      statuses: parseCsv<RelationshipStatus>(searchParams.get("statuses")),
    });
    return apiSuccess(result);
  });
}
