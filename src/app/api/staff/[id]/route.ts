import { apiSuccess, withApiHandler, ApiError } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { updateStaff } from "@/lib/services/staff";
import { STAFF_ROLES, STAFF_STATUSES } from "@/lib/enums";

export async function PATCH(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "ADMIN");

    const body = await request.json();
    if (body.role !== undefined && !STAFF_ROLES.includes(body.role)) {
      throw new ApiError("VALIDATION_ERROR", `role must be one of: ${STAFF_ROLES.join(", ")}.`);
    }
    if (body.status !== undefined && !STAFF_STATUSES.includes(body.status)) {
      throw new ApiError("VALIDATION_ERROR", `status must be one of: ${STAFF_STATUSES.join(", ")}.`);
    }
    if (body.newPin !== undefined && !/^\d{4,8}$/.test(body.newPin)) {
      throw new ApiError("VALIDATION_ERROR", "newPin must be 4-8 digits.");
    }

    const staff = await updateStaff(
      params.id,
      { role: body.role, status: body.status, newPin: body.newPin },
      session.staffId
    );
    return apiSuccess(staff, "Staff member updated.");
  });
}
