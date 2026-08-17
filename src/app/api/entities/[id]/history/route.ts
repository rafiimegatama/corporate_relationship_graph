import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { getEntityHistory } from "@/lib/services/relationship";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const history = await getEntityHistory(params.id);
    return apiSuccess(history);
  });
}
