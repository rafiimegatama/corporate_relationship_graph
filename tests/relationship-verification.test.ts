import { describe, it, expect, beforeEach } from "vitest";
import { resetDb, createEntity } from "./helpers/db";
import {
  createRelationship,
  markUnderReview,
  verifyRelationship,
  rejectRelationship,
  supersedeRelationship,
} from "@/lib/services/relationship";
import { addEvidence, verifyEvidence } from "@/lib/services/evidence";
import { ApiError } from "@/lib/apiResponse";

describe("relationship verification state machine", () => {
  beforeEach(resetDb);

  it("UNVERIFIED -> UNDER_REVIEW -> VERIFIED, with required evidence", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "StateJane" });
    const xyz = await createEntity({ entityType: "COMPANY", displayName: "StateXYZ" });

    const created = await createRelationship(
      { sourceEntityId: jane.id, targetEntityId: xyz.id, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: 100, effectiveFrom: new Date("2024-01-01") },
      "tester"
    );
    expect(created!.status).toBe("UNVERIFIED");

    const underReview = await markUnderReview(created!.id, "tester");
    expect(underReview.status).toBe("UNDER_REVIEW");

    // SHAREHOLDER_OF requires evidence to verify.
    await expect(verifyRelationship(created!.id, "tester")).rejects.toThrow(ApiError);

    const evidence = await addEvidence(created!.id, { documentReference: "Akta 1" }, "tester");
    await verifyEvidence(evidence.id, "tester");

    const verified = await verifyRelationship(created!.id, "tester");
    expect(verified.status).toBe("VERIFIED");
    expect(verified.verifiedBy).toBe("tester");
  });

  it("rejects with a reason and cannot be re-verified afterward", async () => {
    const a = await createEntity({ entityType: "PERSON", displayName: "RejectA" });
    const b = await createEntity({ entityType: "COMPANY", displayName: "RejectB" });
    const created = await createRelationship(
      { sourceEntityId: a.id, targetEntityId: b.id, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: 50, effectiveFrom: new Date("2024-01-01") },
      "tester"
    );

    await expect(rejectRelationship(created!.id, "", "tester")).rejects.toThrow(ApiError);

    const rejected = await rejectRelationship(created!.id, "Insufficient documentation", "tester");
    expect(rejected.status).toBe("REJECTED");
    expect(rejected.rejectedReason).toBe("Insufficient documentation");

    await expect(verifyRelationship(created!.id, "tester")).rejects.toThrow(ApiError);
  });

  it("supersede requires VERIFIED status and closes the old row while opening a new one", async () => {
    const a = await createEntity({ entityType: "PERSON", displayName: "SupersedeA" });
    const b = await createEntity({ entityType: "COMPANY", displayName: "SupersedeB" });
    const created = await createRelationship(
      { sourceEntityId: a.id, targetEntityId: b.id, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: 60, effectiveFrom: new Date("2024-01-01") },
      "tester"
    );

    // Cannot supersede a non-VERIFIED relationship.
    await expect(supersedeRelationship(created!.id, { effectiveFrom: new Date("2025-01-01"), ownershipPercentage: 80 }, "tester")).rejects.toThrow(ApiError);

    const evidence = await addEvidence(created!.id, { documentReference: "Akta 2024" }, "tester");
    await verifyEvidence(evidence.id, "tester");
    await verifyRelationship(created!.id, "tester");

    const result = await supersedeRelationship(created!.id, { effectiveFrom: new Date("2025-01-01"), ownershipPercentage: 80 }, "tester");
    expect(result!.old.status).toBe("SUPERSEDED");
    expect(result!.new.status).toBe("UNVERIFIED");
    expect(result!.new.supersedesRelationshipId).toBe(created!.id);
    expect(Number(result!.new.ownershipPercentage)).toBe(80);
  });

  it("rejects creating a second concurrently-open SHAREHOLDER_OF between the same pair", async () => {
    const a = await createEntity({ entityType: "PERSON", displayName: "ConcurrentA" });
    const b = await createEntity({ entityType: "COMPANY", displayName: "ConcurrentB" });
    await createRelationship(
      { sourceEntityId: a.id, targetEntityId: b.id, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: 50, effectiveFrom: new Date("2024-01-01") },
      "tester"
    );

    await expect(
      createRelationship(
        { sourceEntityId: a.id, targetEntityId: b.id, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: 30, effectiveFrom: new Date("2024-06-01") },
        "tester"
      )
    ).rejects.toThrow(ApiError);
  });
});
