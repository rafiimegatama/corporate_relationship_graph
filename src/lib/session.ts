import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { COOKIE_NAME } from "./sessionCookieName";

// Minimal local auth session — stateless signed cookie (HMAC), no session
// table. Appropriate for a single-office LAN app (CLAUDE.md §4).

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12h — a work day

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set.");
  return s;
}

// Defaults to false so plain-HTTP LAN access still works; must be opted
// into once the Caddy TLS front door is confirmed reachable (see
// docs/DEPLOYMENT.md) — flipping it before then silently drops the session
// cookie on every plain-HTTP request.
export function cookieSecure(): boolean {
  return process.env.COOKIE_SECURE === "true";
}

export interface SessionPayload {
  staffId: string;
  staffName: string;
  role: string;
  exp: number;
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("hex");
}

export function createSessionCookieValue(staffId: string, staffName: string, role: string): string {
  const payload: SessionPayload = { staffId, staffName, role, exp: Date.now() + SESSION_TTL_MS };
  const json = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = sign(json);
  return `${json}.${sig}`;
}

export function verifySessionCookieValue(value: string | undefined | null): SessionPayload | null {
  if (!value) return null;
  const [json, sig] = value.split(".");
  if (!json || !sig) return null;
  const expectedSig = sign(json);
  if (sig.length !== expectedSig.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const payload = JSON.parse(Buffer.from(json, "base64url").toString("utf8")) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export { COOKIE_NAME };

// PIN hashing via scrypt (Node built-in, no extra dependency).
export function hashPin(pin: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPin(pin: string, hash: string, salt: string): boolean {
  const candidate = scryptSync(pin, salt, 64);
  const stored = Buffer.from(hash, "hex");
  if (candidate.length !== stored.length) return false;
  return timingSafeEqual(candidate, stored);
}
