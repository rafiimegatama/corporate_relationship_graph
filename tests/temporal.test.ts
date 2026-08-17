import { describe, it, expect } from "vitest";
import { isRelationshipActiveAt, isStatusCurrent } from "@/lib/temporal";

describe("isRelationshipActiveAt", () => {
  it("is active when asOfDate is within [effectiveFrom, effectiveTo]", () => {
    const rel = { effectiveFrom: new Date("2024-01-01"), effectiveTo: new Date("2024-12-31") };
    expect(isRelationshipActiveAt(rel, new Date("2024-06-15"))).toBe(true);
  });

  it("is active at the exact effectiveFrom boundary", () => {
    const rel = { effectiveFrom: new Date("2024-01-01"), effectiveTo: null };
    expect(isRelationshipActiveAt(rel, new Date("2024-01-01"))).toBe(true);
  });

  it("is active at the exact effectiveTo boundary", () => {
    const rel = { effectiveFrom: new Date("2024-01-01"), effectiveTo: new Date("2024-12-31") };
    expect(isRelationshipActiveAt(rel, new Date("2024-12-31"))).toBe(true);
  });

  it("is not active before effectiveFrom (future relationship)", () => {
    const rel = { effectiveFrom: new Date("2025-01-01"), effectiveTo: null };
    expect(isRelationshipActiveAt(rel, new Date("2024-06-15"))).toBe(false);
  });

  it("is not active after effectiveTo (expired relationship)", () => {
    const rel = { effectiveFrom: new Date("2020-01-01"), effectiveTo: new Date("2022-12-31") };
    expect(isRelationshipActiveAt(rel, new Date("2024-01-01"))).toBe(false);
  });

  it("null effectiveTo means currently open-ended", () => {
    const rel = { effectiveFrom: new Date("2020-01-01"), effectiveTo: null };
    expect(isRelationshipActiveAt(rel, new Date("2099-01-01"))).toBe(true);
  });
});

describe("isStatusCurrent", () => {
  it("treats REJECTED and SUPERSEDED as permanently historical", () => {
    expect(isStatusCurrent("REJECTED")).toBe(false);
    expect(isStatusCurrent("SUPERSEDED")).toBe(false);
  });

  it("treats UNVERIFIED, UNDER_REVIEW, VERIFIED as current", () => {
    expect(isStatusCurrent("UNVERIFIED")).toBe(true);
    expect(isStatusCurrent("UNDER_REVIEW")).toBe(true);
    expect(isStatusCurrent("VERIFIED")).toBe(true);
  });
});
