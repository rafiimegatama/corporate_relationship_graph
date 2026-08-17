import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { getNeighbors } from "@/lib/services/graph";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ entityId: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const asOfDateParam = searchParams.get("asOfDate");
    const result = await getNeighbors(params.entityId, {
      asOfDate: asOfDateParam ? new Date(asOfDateParam) : undefined,
    });
    return apiSuccess(result);
  });
}
