import { ApiError } from "./apiResponse";
import type { SessionPayload } from "./session";
import type { StaffRole } from "./enums";

// Deterministic role -> permitted-action map (Section 24). Intentionally a
// flat lookup table, not a generic policy engine — this app has exactly
// four roles and seven actions; a rules engine would be unjustified
// complexity for that scope.
export type Action = "VIEW" | "CREATE" | "EDIT" | "VERIFY" | "SUPERSEDE" | "MERGE" | "ADMIN";

const ROLE_ACTIONS: Record<StaffRole, Action[]> = {
  VIEWER: ["VIEW"],
  EDITOR: ["VIEW", "CREATE", "EDIT"],
  VERIFIER: ["VIEW", "CREATE", "EDIT", "VERIFY", "SUPERSEDE"],
  ADMIN: ["VIEW", "CREATE", "EDIT", "VERIFY", "SUPERSEDE", "MERGE", "ADMIN"],
};

export function hasPermission(role: string, action: Action): boolean {
  const actions = ROLE_ACTIONS[role as StaffRole];
  return actions ? actions.includes(action) : false;
}

// Call after getCurrentSession() in any route that mutates data. Throws a
// 403 ApiError (caught by withApiHandler) rather than returning a boolean,
// so callers can't accidentally skip the check.
export function requirePermission(session: SessionPayload, action: Action): void {
  if (!hasPermission(session.role, action)) {
    throw new ApiError(
      "FORBIDDEN",
      `Role ${session.role} is not permitted to perform ${action}.`,
      403
    );
  }
}
