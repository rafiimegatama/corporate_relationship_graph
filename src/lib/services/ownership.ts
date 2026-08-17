import { prisma } from "../prisma";
import { isRelationshipActiveAt, isStatusCurrent } from "../temporal";
import { GRAPH_MAX_NODES, clampDepth } from "../graphLimits";
import type { Entity, Relationship } from "@prisma/client";

// Ownership calculation — the ONE canonical implementation
// (CLAUDE.md §5.4, Section 11). Only SHAREHOLDER_OF edges participate in
// automatic traversal (RELATIONSHIP_TYPE_RULES.ownershipTraversalParticipant
// in src/lib/enums.ts) — BENEFICIAL_OWNER_OF is a verified declarative
// overlay, deliberately excluded here to avoid double-counting the same
// stake once both a SHAREHOLDER_OF chain and a verified UBO declaration
// exist for the same pair.
//
// Every result carries the full path + evidence + verification metadata.
// Never return a bare percentage — label results "Calculated indirect
// ownership", never "Confirmed beneficial owner", unless the caller
// separately surfaces an explicit human-verified BENEFICIAL_OWNER_OF row
// for that exact pair (see getVerifiedBeneficialOwnership below).

type Edge = Relationship & { source: Entity; target: Entity };

export interface OwnershipPathStep {
  relationshipId: string;
  sourceEntity: Entity;
  targetEntity: Entity;
  percentage: number;
  status: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  evidenceVerifiedCount: number;
}

export interface OwnershipPath {
  steps: OwnershipPathStep[];
  cumulativePercentage: number;
}

export interface OwnershipSummary {
  rootEntity: Entity;
  totalPercentage: number;
  paths: OwnershipPath[];
  dataQualityWarning: string | null;
}

async function directOwnerEdges(targetEntityId: string, asOfDate: Date): Promise<Edge[]> {
  const rows = await prisma.relationship.findMany({
    where: { targetEntityId, relationshipType: "SHAREHOLDER_OF" },
    include: { source: true, target: true },
  });
  return rows.filter((r) => isStatusCurrent(r.status) && isRelationshipActiveAt(r, asOfDate));
}

async function evidenceVerifiedCount(relationshipId: string): Promise<number> {
  return prisma.evidence.count({ where: { relationshipId, verificationStatus: "VERIFIED" } });
}

function toStep(edge: Edge, evidenceCount: number): OwnershipPathStep {
  return {
    relationshipId: edge.id,
    sourceEntity: edge.source,
    targetEntity: edge.target,
    percentage: edge.ownershipPercentage ? Number(edge.ownershipPercentage) : 0,
    status: edge.status,
    effectiveFrom: edge.effectiveFrom,
    effectiveTo: edge.effectiveTo,
    evidenceVerifiedCount: evidenceCount,
  };
}

export async function calculateDirectOwnership(targetEntityId: string, asOfDate: Date = new Date()) {
  const edges = await directOwnerEdges(targetEntityId, asOfDate);
  return Promise.all(
    edges.map(async (edge) => toStep(edge, await evidenceVerifiedCount(edge.id)))
  );
}

// Backward walk from target up through its chain of owners, collecting
// every simple path (cycle guard: never revisit a source already in the
// current path) up to maxDepth. Bounded by a shared node-visit budget so a
// pathological graph can't blow up total DB queries, matching Section 10's
// bound on graph traversal generally.
async function collectOwnershipChains(
  targetEntityId: string,
  asOfDate: Date,
  maxDepth: number,
  budget: { count: number }
): Promise<Edge[][]> {
  const results: Edge[][] = [];

  async function walk(currentEntityId: string, path: Edge[]): Promise<void> {
    if (path.length >= maxDepth || budget.count >= GRAPH_MAX_NODES) {
      if (path.length > 0) results.push(path);
      return;
    }
    const owners = await directOwnerEdges(currentEntityId, asOfDate);
    const unvisited = owners.filter((e) => !path.some((p) => p.sourceEntityId === e.sourceEntityId));

    if (unvisited.length === 0) {
      if (path.length > 0) results.push(path);
      return;
    }

    for (const edge of unvisited) {
      if (budget.count >= GRAPH_MAX_NODES) break;
      budget.count++;
      await walk(edge.sourceEntityId, [...path, edge]);
    }
  }

  await walk(targetEntityId, []);
  return results;
}

// Groups every ultimate-owner-to-target chain by its root (ultimate) owner
// and SUMS the percentage across that owner's distinct paths — an owner who
// reaches the target via two independent chains genuinely holds the sum of
// both stakes. Percentages are never summed across DIFFERENT root owners.
// If a root's total exceeds 100%, that signals conflicting/overlapping
// verified data — flagged for human review, not silently truncated
// (Section 11: "do not blindly sum percentages... define and document
// aggregation rules").
export async function calculateIndirectOwnership(
  targetEntityId: string,
  asOfDate: Date = new Date(),
  maxDepthOverride?: number
): Promise<{ summaries: OwnershipSummary[]; truncated: boolean }> {
  const maxDepth = clampDepth(maxDepthOverride);
  const budget = { count: 0 };
  const chains = await collectOwnershipChains(targetEntityId, asOfDate, maxDepth, budget);
  const truncated = budget.count >= GRAPH_MAX_NODES;

  const byRoot = new Map<string, { rootEntity: Entity; paths: OwnershipPath[] }>();

  for (const chain of chains) {
    // chain[0] = edge into targetEntityId (direct owner); chain[last] =
    // edge whose source is the ultimate/root owner in this chain.
    const rootEdge = chain[chain.length - 1];
    const rootId = rootEdge.sourceEntityId;
    const cumulativePercentage = chain.reduce((acc, e) => acc * ((e.ownershipPercentage ? Number(e.ownershipPercentage) : 0) / 100), 1) * 100;

    const stepsWithEvidence = await Promise.all(
      // Reverse to natural reading order: root owner -> ... -> target.
      [...chain].reverse().map(async (e) => toStep(e, await evidenceVerifiedCount(e.id)))
    );

    const entry = byRoot.get(rootId) ?? { rootEntity: rootEdge.source, paths: [] };
    entry.paths.push({ steps: stepsWithEvidence, cumulativePercentage });
    byRoot.set(rootId, entry);
  }

  const summaries: OwnershipSummary[] = Array.from(byRoot.values()).map(({ rootEntity, paths }) => {
    const totalPercentage = paths.reduce((sum, p) => sum + p.cumulativePercentage, 0);
    return {
      rootEntity,
      totalPercentage,
      paths,
      dataQualityWarning:
        totalPercentage > 100
          ? `Calculated total (${totalPercentage.toFixed(2)}%) exceeds 100% across ${paths.length} path(s) — review underlying relationships for conflicting or overlapping data.`
          : null,
    };
  });

  summaries.sort((a, b) => b.totalPercentage - a.totalPercentage);
  return { summaries, truncated };
}

// Forward search restricted to a specific source (used by relationship
// search "how does Jane own PT ABC" rather than "who owns PT ABC" at
// large). Same SHAREHOLDER_OF-only, bounded, cycle-safe traversal.
export async function findOwnershipPaths(
  sourceEntityId: string,
  targetEntityId: string,
  asOfDate: Date = new Date(),
  maxDepthOverride?: number
): Promise<{ paths: OwnershipPath[]; truncated: boolean }> {
  const maxDepth = clampDepth(maxDepthOverride);
  const budget = { count: 0 };
  const chains = await collectOwnershipChains(targetEntityId, asOfDate, maxDepth, budget);
  const truncated = budget.count >= GRAPH_MAX_NODES;

  const matching = chains.filter((chain) => chain[chain.length - 1].sourceEntityId === sourceEntityId);
  const paths = await Promise.all(
    matching.map(async (chain) => {
      const cumulativePercentage = chain.reduce((acc, e) => acc * ((e.ownershipPercentage ? Number(e.ownershipPercentage) : 0) / 100), 1) * 100;
      const steps = await Promise.all([...chain].reverse().map(async (e) => toStep(e, await evidenceVerifiedCount(e.id))));
      return { steps, cumulativePercentage };
    })
  );
  return { paths, truncated };
}

// The explicit, human-verified counterpart to a calculated path — surfaced
// separately so the UI can show both without conflating "calculated" with
// "confirmed" (Section 11 / CLAUDE.md §5.4).
export async function getVerifiedBeneficialOwnership(sourceEntityId: string, targetEntityId: string, asOfDate: Date = new Date()) {
  const rows = await prisma.relationship.findMany({
    where: {
      sourceEntityId,
      targetEntityId,
      relationshipType: "BENEFICIAL_OWNER_OF",
      status: "VERIFIED",
    },
    include: { source: true, target: true },
  });
  return rows.filter((r) => isRelationshipActiveAt(r, asOfDate));
}
