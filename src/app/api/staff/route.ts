import { apiSuccess, withApiHandler, ApiError } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { createStaff, listStaffFull, listStaffMinimal } from "@/lib/services/staff";
import { STAFF_ROLES } from "@/lib/enums";
import { verifySessionCookieValue, COOKIE_NAME } from "@/lib/session";

// Unauthenticated callers (the login page, before a session exists) get the
// minimal {id, name} list needed to populate the staff picker. An
// authenticated ADMIN gets the full list (role/status) for staff
// management. Same endpoint, response shape gated by session — avoids a
// second near-duplicate route just for the login-page case.
export async function GET(request: Request) {
  return withApiHandler(async () => {
    const cookieHeader = request.headers.get("cookie");
    const raw = cookieHeader
      ?.split(";")
      .map((p) => p.trim())
      .find((p) => p.startsWith(`${COOKIE_NAME}=`))
      ?.split("=")[1];
    const session = verifySessionCookieValue(raw ? decodeURIComponent(raw) : null);

    if (session && session.role === "ADMIN") {
      return apiSuccess(await listStaffFull());
    }
    return apiSuccess(await listStaffMinimal());
  });
}

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const session = getCurrentSession(request);
    requirePermission(session, "ADMIN");

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const pin = typeof body.pin === "string" ? body.pin : "";
    const role = body.role;
    if (!name) throw new ApiError("VALIDATION_ERROR", "name is required.");
    if (!/^\d{4,8}$/.test(pin)) throw new ApiError("VALIDATION_ERROR", "pin must be 4-8 digits.");
    if (!STAFF_ROLES.includes(role)) throw new ApiError("VALIDATION_ERROR", `role must be one of: ${STAFF_ROLES.join(", ")}.`);

    const staff = await createStaff({ name, pin, role }, session.staffId);
    return apiSuccess(staff, "Staff member created.", 201);
  });
}
