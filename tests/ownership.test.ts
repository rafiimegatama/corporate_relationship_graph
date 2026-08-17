import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb, createEntity } from "./helpers/db";
import { calculateIndirectOwnership, calculateDirectOwnership } from "@/lib/services/ownership";

async function shareholderEdge(sourceId: string, targetId: string, percentage: number) {
  return prisma.relationship.create({
    data: {
      sourceEntityId: sourceId,
      targetEntityId: targetId,
      relationshipType: "SHAREHOLDER_OF",
      status: "VERIFIED",
      ownershipPercentage: percentage,
      effectiveFrom: new Date("2020-01-01"),
      createdBy: "test-runner",
      verifiedBy: "test-runner",
      verifiedAt: new Date(),
    },
  });
}

describe("ownership calculation", () => {
  beforeEach(resetDb);

  it("100% x 80% = 80% for a single-chain indirect path", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane Doe" });
    const xyz = await createEntity({ entityType: "COMPANY", displayName: "PT XYZ" });
    const abc = await createEntity({ entityType: "COMPANY", displayName: "PT ABC" });

    await shareholderEdge(jane.id, xyz.id, 100);
    await shareholderEdge(xyz.id, abc.id, 80);

    const { summaries } = await calculateIndirectOwnership(abc.id);
    const janeSummary = summaries.find((s) => s.rootEntity.id === jane.id);
    expect(janeSummary).toBeDefined();
    expect(janeSummary!.totalPercentage).toBeCloseTo(80, 5);
    expect(janeSummary!.paths).toHaveLength(1);
    expect(janeSummary!.paths[0].steps.map((s) => s.sourceEntity.id)).toEqual([jane.id, xyz.id]);
  });

  it("60% x 80% = 48% for a partial-ownership chain", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane Partial" });
    const xyz = await createEntity({ entityType: "COMPANY", displayName: "PT XYZ 2" });
    const abc = await createEntity({ entityType: "COMPANY", displayName: "PT ABC 2" });

    await shareholderEdge(jane.id, xyz.id, 60);
    await shareholderEdge(xyz.id, abc.id, 80);

    const { summaries } = await calculateIndirectOwnership(abc.id);
    const janeSummary = summaries.find((s) => s.rootEntity.id === jane.id);
    expect(janeSummary!.totalPercentage).toBeCloseTo(48, 5);
  });

  it("sums percentages across two independent paths from the same root owner", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane MultiPath" });
    const holdA = await createEntity({ entityType: "COMPANY", displayName: "Holding A" });
    const holdB = await createEntity({ entityType: "COMPANY", displayName: "Holding B" });
    const target = await createEntity({ entityType: "COMPANY", displayName: "Target Co" });

    // Jane -> Holding A -> Target (100% x 30% = 30%)
    await shareholderEdge(jane.id, holdA.id, 100);
    await shareholderEdge(holdA.id, target.id, 30);
    // Jane -> Holding B -> Target (100% x 20% = 20%)
    await shareholderEdge(jane.id, holdB.id, 100);
    await shareholderEdge(holdB.id, target.id, 20);

    const { summaries } = await calculateIndirectOwnership(target.id);
    const janeSummary = summaries.find((s) => s.rootEntity.id === jane.id);
    expect(janeSummary!.paths).toHaveLength(2);
    expect(janeSummary!.totalPercentage).toBeCloseTo(50, 5); // 30 + 20, summed across independent paths
    expect(janeSummary!.dataQualityWarning).toBeNull();
  });

  it("flags a data-quality warning when a root's total exceeds 100%", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane Overlap" });
    const holdA = await createEntity({ entityType: "COMPANY", displayName: "Holding C" });
    const holdB = await createEntity({ entityType: "COMPANY", displayName: "Holding D" });
    const target = await createEntity({ entityType: "COMPANY", displayName: "Target Overlap Co" });

    await shareholderEdge(jane.id, holdA.id, 100);
    await shareholderEdge(holdA.id, target.id, 70);
    await shareholderEdge(jane.id, holdB.id, 100);
    await shareholderEdge(holdB.id, target.id, 60);

    const { summaries } = await calculateIndirectOwnership(target.id);
    const janeSummary = summaries.find((s) => s.rootEntity.id === jane.id);
    expect(janeSummary!.totalPercentage).toBeCloseTo(130, 5);
    expect(janeSummary!.dataQualityWarning).not.toBeNull();
  });

  it("direct ownership returns only immediate SHAREHOLDER_OF edges, not transitive ones", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane Direct" });
    const xyz = await createEntity({ entityType: "COMPANY", displayName: "PT XYZ 3" });
    const abc = await createEntity({ entityType: "COMPANY", displayName: "PT ABC 3" });
    await shareholderEdge(jane.id, xyz.id, 100);
    await shareholderEdge(xyz.id, abc.id, 80);

    const directOfAbc = await calculateDirectOwnership(abc.id);
    expect(directOfAbc).toHaveLength(1);
    expect(directOfAbc[0].sourceEntity.id).toBe(xyz.id);
    expect(directOfAbc[0].percentage).toBe(80);
  });

  it("does not traverse through a cycle infinitely (A owns B owns A)", async () => {
    const a = await createEntity({ entityType: "COMPANY", displayName: "Cycle A" });
    const b = await createEntity({ entityType: "COMPANY", displayName: "Cycle B" });
    await shareholderEdge(a.id, b.id, 50);
    await shareholderEdge(b.id, a.id, 50);

    const { summaries, truncated } = await calculateIndirectOwnership(b.id);
    expect(truncated).toBe(false);
    // Must terminate and produce a finite result, not hang or throw.
    expect(Array.isArray(summaries)).toBe(true);
  });

  it("BENEFICIAL_OWNER_OF edges do not participate in indirect traversal", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "Jane UBO" });
    const target = await createEntity({ entityType: "COMPANY", displayName: "UBO Target Co" });
    await prisma.relationship.create({
      data: {
        sourceEntityId: jane.id,
        targetEntityId: target.id,
        relationshipType: "BENEFICIAL_OWNER_OF",
        status: "VERIFIED",
        ownershipPercentage: 100,
        effectiveFrom: new Date("2020-01-01"),
        createdBy: "test-runner",
        verifiedBy: "test-runner",
        verifiedAt: new Date(),
      },
    });

    const { summaries } = await calculateIndirectOwnership(target.id);
    expect(summaries.find((s) => s.rootEntity.id === jane.id)).toBeUndefined();
  });
});
