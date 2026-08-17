import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_NAME, verifySessionCookieValue } from "./session";

// Real (cryptographically verified) session check for Server Component
// pages. Middleware only does a cookie-presence check for UX (fast
// redirect before rendering); this is the actual enforcement.
// Next 15+ made cookies() async — this function is async accordingly, and
// every call site must `await requireSession()`.
export async function requireSession() {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  const session = verifySessionCookieValue(raw);
  if (!session) redirect("/login");
  return session;
}
