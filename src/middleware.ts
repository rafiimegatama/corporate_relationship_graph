import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/sessionCookieName";

// Fast UX redirect based on cookie PRESENCE only — not a cryptographic
// check (that happens in requireSession()/getCurrentSession() on every
// Server Component / API route). This just avoids a flash of protected
// content before the real check runs.
export function middleware(request: NextRequest) {
  const hasCookie = Boolean(request.cookies.get(COOKIE_NAME)?.value);
  const { pathname } = request.nextUrl;

  if (!hasCookie && pathname !== "/login" && !pathname.startsWith("/api/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  if (hasCookie && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
