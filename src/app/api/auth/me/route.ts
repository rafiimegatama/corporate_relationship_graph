import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";

export async function GET(request: Request) {
  return withApiHandler(async () => {
    const session = getCurrentSession(request);
    return apiSuccess({ staffId: session.staffId, staffName: session.staffName, role: session.role });
  });
}
