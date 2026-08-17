import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { getEntityHistory } from "@/lib/services/relationship";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    const history = await getEntityHistory(params.id);
    return apiSuccess(history);
  });
}
