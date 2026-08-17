import { describe, it, expect } from "vitest";
import { hasPermission, requirePermission } from "@/lib/permissions";
import { ApiError } from "@/lib/apiResponse";

describe("role permission map", () => {
  it("VIEWER can only VIEW", () => {
    expect(hasPermission("VIEWER", "VIEW")).toBe(true);
    expect(hasPermission("VIEWER", "CREATE")).toBe(false);
    expect(hasPermission("VIEWER", "VERIFY")).toBe(false);
  });

  it("EDITOR can create/edit but not verify or merge", () => {
    expect(hasPermission("EDITOR", "CREATE")).toBe(true);
    expect(hasPermission("EDITOR", "EDIT")).toBe(true);
    expect(hasPermission("EDITOR", "VERIFY")).toBe(false);
    expect(hasPermission("EDITOR", "MERGE")).toBe(false);
  });

  it("VERIFIER can verify/supersede but not merge or admin", () => {
    expect(hasPermission("VERIFIER", "VERIFY")).toBe(true);
    expect(hasPermission("VERIFIER", "SUPERSEDE")).toBe(true);
    expect(hasPermission("VERIFIER", "MERGE")).toBe(false);
    expect(hasPermission("VERIFIER", "ADMIN")).toBe(false);
  });

  it("ADMIN can do everything", () => {
    for (const action of ["VIEW", "CREATE", "EDIT", "VERIFY", "SUPERSEDE", "MERGE", "ADMIN"] as const) {
      expect(hasPermission("ADMIN", action)).toBe(true);
    }
  });

  it("requirePermission throws a 403 ApiError when the role lacks the action", () => {
    const session = { staffId: "1", staffName: "x", role: "VIEWER", exp: Date.now() + 10000 };
    expect(() => requirePermission(session, "CREATE")).toThrow(ApiError);
    try {
      requirePermission(session, "CREATE");
    } catch (err) {
      expect((err as ApiError).status).toBe(403);
    }
  });
});
