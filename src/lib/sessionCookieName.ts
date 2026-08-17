// Split out from session.ts so middleware.ts (Edge runtime) can read the
// cookie name without pulling in session.ts's Node `crypto` import — the
// Edge runtime doesn't support Node crypto, and middleware only ever needs
// the cookie's PRESENCE, never to verify its signature (that happens in
// requireSession()/getCurrentSession(), both Node-runtime).
export const COOKIE_NAME = "crg_session";
