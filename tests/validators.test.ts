import { describe, it, expect } from "vitest";
import { validateRelationshipSemantics } from "@/lib/validators";
import { ApiError } from "@/lib/apiResponse";

describe("validateRelationshipSemantics", () => {
  it("accepts a valid SHAREHOLDER_OF with ownership percentage", () => {
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "SHAREHOLDER_OF",
        sourceEntityType: "PERSON",
        targetEntityType: "COMPANY",
        ownershipPercentage: 100,
        effectiveFrom: new Date("2024-01-01"),
        effectiveTo: undefined,
      })
    ).not.toThrow();
  });

  it("rejects SHAREHOLDER_OF without ownership percentage (required for this type)", () => {
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "SHAREHOLDER_OF",
        sourceEntityType: "PERSON",
        targetEntityType: "COMPANY",
        ownershipPercentage: undefined,
        effectiveFrom: new Date("2024-01-01"),
        effectiveTo: undefined,
      })
    ).toThrow(ApiError);
  });

  it("rejects an ownership percentage on DIRECTOR_OF (type does not use it)", () => {
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "DIRECTOR_OF",
        sourceEntityType: "PERSON",
        targetEntityType: "COMPANY",
        ownershipPercentage: 50,
        effectiveFrom: new Date("2024-01-01"),
        effectiveTo: undefined,
      })
    ).toThrow(ApiError);
  });

  it("rejects a source entity type not permitted for the relationship type", () => {
    // DIRECTOR_OF only permits a PERSON source, never a COMPANY.
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "DIRECTOR_OF",
        sourceEntityType: "COMPANY",
        targetEntityType: "COMPANY",
        ownershipPercentage: undefined,
        effectiveFrom: new Date("2024-01-01"),
        effectiveTo: undefined,
      })
    ).toThrow(ApiError);
  });

  it("rejects effectiveTo before effectiveFrom", () => {
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "RELATED_TO",
        sourceEntityType: "PERSON",
        targetEntityType: "PERSON",
        ownershipPercentage: undefined,
        effectiveFrom: new Date("2024-06-01"),
        effectiveTo: new Date("2024-01-01"),
      })
    ).toThrow(ApiError);
  });

  it("accepts BENEFICIAL_OWNER_OF with an optional ownership percentage", () => {
    expect(() =>
      validateRelationshipSemantics({
        relationshipType: "BENEFICIAL_OWNER_OF",
        sourceEntityType: "PERSON",
        targetEntityType: "COMPANY",
        ownershipPercentage: 80,
        effectiveFrom: new Date("2024-01-01"),
        effectiveTo: undefined,
      })
    ).not.toThrow();
  });
});
