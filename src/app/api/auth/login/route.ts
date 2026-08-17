import { prisma } from "@/lib/prisma";
import { apiSuccess, withApiHandler, ApiError } from "@/lib/apiResponse";
import { COOKIE_NAME, cookieSecure, createSessionCookieValue, verifyPin } from "@/lib/session";
import { loginAttemptTracker } from "@/lib/loginRateLimit";

export async function POST(request: Request) {
  return withApiHandler(async () => {
    const body = await request.json();
    const { staffId, pin } = body;
    if (!staffId || !pin) throw new ApiError("VALIDATION_ERROR", "Select a staff member and enter your PIN.");

    const lockout = loginAttemptTracker.checkLockout(staffId);
    if (lockout.locked) {
      const minutes = Math.ceil(lockout.retryAfterMs / 60000);
      throw new ApiError("ACCOUNT_LOCKED", `Too many incorrect PIN attempts. Try again in ${minutes} minute(s).`, 429);
    }

    const staff = await prisma.staff.findUnique({ where: { id: staffId } });
    if (!staff || staff.status !== "ACTIVE" || !verifyPin(pin, staff.pinHash, staff.pinSalt)) {
      loginAttemptTracker.recordFailure(staffId);
      // Identical message whether staff doesn't exist or PIN is wrong —
      // doesn't help enumerate valid staff IDs.
      throw new ApiError("INVALID_CREDENTIALS", "Incorrect PIN. Please try again.", 401);
    }
    loginAttemptTracker.recordSuccess(staffId);

    const res = apiSuccess({ id: staff.id, name: staff.name, role: staff.role }, "Login successful.");
    res.cookies.set(COOKIE_NAME, createSessionCookieValue(staff.id, staff.name, staff.role), {
      httpOnly: true,
      secure: cookieSecure(),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  });
}
