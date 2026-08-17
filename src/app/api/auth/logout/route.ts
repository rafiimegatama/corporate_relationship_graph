import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { COOKIE_NAME, cookieSecure } from "@/lib/session";

export async function POST() {
  return withApiHandler(async () => {
    const res = apiSuccess(null, "Logged out.");
    res.cookies.set(COOKIE_NAME, "", { httpOnly: true, secure: cookieSecure(), sameSite: "lax", path: "/", maxAge: 0 });
    return res;
  });
}
