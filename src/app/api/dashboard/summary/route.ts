import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { getDashboardSummary } from "@/lib/services/dashboard";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    getCurrentSession(request);
    return apiSuccess(await getDashboardSummary());
  });
}
