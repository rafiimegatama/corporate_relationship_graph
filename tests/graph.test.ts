import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb, createEntity } from "./helpers/db";
import { getSubgraph, findRelationshipPath } from "@/lib/services/graph";

async function edge(sourceId: string, targetId: string, type = "RELATED_TO") {
  return prisma.relationship.create({
    data: {
      sourceEntityId: sourceId,
      targetEntityId: targetId,
      relationshipType: type,
      status: "VERIFIED",
      effectiveFrom: new Date("2020-01-01"),
      createdBy: "test-runner",
      verifiedBy: "test-runner",
      verifiedAt: new Date(),
    },
  });
}

describe("graph traversal", () => {
  beforeEach(resetDb);

  it("depth 1 returns only immediate neighbors", async () => {
    const a = await createEntity({ displayName: "A" });
    const b = await createEntity({ displayName: "B" });
    const c = await createEntity({ displayName: "C" });
    await edge(a.id, b.id);
    await edge(b.id, c.id);

    const result = await getSubgraph(a.id, { depth: 1 });
    const ids = result.nodes.map((n) => n.id);
    expect(ids).toContain(a.id);
    expect(ids).toContain(b.id);
    expect(ids).not.toContain(c.id);
  });

  it("depth 2 reaches second-degree neighbors", async () => {
    const a = await createEntity({ displayName: "A2" });
    const b = await createEntity({ displayName: "B2" });
    const c = await createEntity({ displayName: "C2" });
    await edge(a.id, b.id);
    await edge(b.id, c.id);

    const result = await getSubgraph(a.id, { depth: 2 });
    const ids = result.nodes.map((n) => n.id);
    expect(ids).toContain(c.id);
  });

  it("handles a cycle without infinite looping or duplicate nodes", async () => {
    const a = await createEntity({ displayName: "CycleA" });
    const b = await createEntity({ displayName: "CycleB" });
    const c = await createEntity({ displayName: "CycleC" });
    await edge(a.id, b.id);
    await edge(b.id, c.id);
    await edge(c.id, a.id);

    const result = await getSubgraph(a.id, { depth: 4 });
    const ids = result.nodes.map((n) => n.id);
    // Each node appears exactly once even though the cycle revisits `a`.
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(a.id);
    expect(ids).toContain(b.id);
    expect(ids).toContain(c.id);
  });

  it("handles duplicate paths between the same two nodes without duplicating the node", async () => {
    const a = await createEntity({ displayName: "DupA" });
    const b = await createEntity({ displayName: "DupB" });
    await edge(a.id, b.id, "RELATED_TO");
    await edge(a.id, b.id, "REPRESENTS");

    const result = await getSubgraph(a.id, { depth: 1 });
    const bOccurrences = result.nodes.filter((n) => n.id === b.id);
    expect(bOccurrences).toHaveLength(1);
    expect(result.edges).toHaveLength(2);
  });

  it("respects an explicit depth clamp for a long chain", async () => {
    const nodes = await Promise.all(Array.from({ length: 6 }, (_, i) => createEntity({ displayName: `Chain${i}` })));
    for (let i = 0; i < nodes.length - 1; i++) {
      await edge(nodes[i].id, nodes[i + 1].id);
    }

    const result = await getSubgraph(nodes[0].id, { depth: 2 });
    const ids = result.nodes.map((n) => n.id);
    expect(ids).toContain(nodes[2].id);
    expect(ids).not.toContain(nodes[4].id);
  });

  it("findRelationshipPath finds a multi-hop connection across relationship types", async () => {
    const jane = await createEntity({ entityType: "PERSON", displayName: "PathJane" });
    const xyz = await createEntity({ entityType: "COMPANY", displayName: "PathXYZ" });
    const john = await createEntity({ entityType: "PERSON", displayName: "PathJohn" });
    await edge(jane.id, xyz.id, "SHAREHOLDER_OF");
    await edge(john.id, xyz.id, "DIRECTOR_OF");

    const result = await findRelationshipPath(jane.id, john.id);
    expect(result).not.toBeNull();
    expect(result!.path.length).toBe(2);
  });

  it("findRelationshipPath returns null for disconnected entities", async () => {
    const isolated1 = await createEntity({ displayName: "Isolated1" });
    const isolated2 = await createEntity({ displayName: "Isolated2" });
    const result = await findRelationshipPath(isolated1.id, isolated2.id);
    expect(result).toBeNull();
  });
});
