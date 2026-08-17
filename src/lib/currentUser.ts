import { ApiError } from "./apiResponse";
import { COOKIE_NAME, verifySessionCookieValue, type SessionPayload } from "./session";

function parseCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

// Reads and verifies the signed session cookie from a Request. This is the
// real enforcement (not a client-trusted header) — every API route mutation
// must call this, never trust a client-supplied "actor" field.
export function getCurrentSession(request: Request): SessionPayload {
  const cookieHeader = request.headers.get("cookie");
  const raw = parseCookie(cookieHeader, COOKIE_NAME);
  const session = verifySessionCookieValue(raw);
  if (!session) {
    throw new ApiError("UNAUTHENTICATED", "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.", 401);
  }
  return session;
}

export function getCurrentUser(request: Request): string {
  return getCurrentSession(request).staffName;
}
