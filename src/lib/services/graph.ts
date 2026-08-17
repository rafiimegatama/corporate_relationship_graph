import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { isRelationshipActiveAt, isStatusCurrent } from "../temporal";
import { clampDepth, GRAPH_MAX_NODES, GRAPH_MAX_EDGES } from "../graphLimits";
import type { RelationshipType, RelationshipStatus } from "../enums";
import type { Entity, Relationship } from "@prisma/client";

export interface GraphQueryOptions {
  asOfDate?: Date;
  relationshipTypes?: RelationshipType[];
  statuses?: RelationshipStatus[];
  depth?: number;
}

export interface SubgraphResult {
  nodes: Entity[];
  edges: (Relationship & { source: Entity; target: Entity })[];
  truncated: boolean;
  depthReached: number;
}

function passesFilters(
  relationship: Relationship,
  opts: GraphQueryOptions,
  asOfDate: Date
): boolean {
  if (opts.statuses && opts.statuses.length > 0) {
    if (!opts.statuses.includes(relationship.status as RelationshipStatus)) return false;
  } else if (!isStatusCurrent(relationship.status)) {
    return false;
  }
  if (opts.relationshipTypes && opts.relationshipTypes.length > 0) {
    if (!opts.relationshipTypes.includes(relationship.relationshipType as RelationshipType)) return false;
  }
  return isRelationshipActiveAt(
    { effectiveFrom: relationship.effectiveFrom, effectiveTo: relationship.effectiveTo },
    asOfDate
  );
}

// Bounded BFS in both directions from a starting entity — the single
// traversal implementation behind getNeighbors/getSubgraph (Section 10).
// Never issues an unbounded query: each level is fetched by a single
// findMany scoped to the current frontier's node IDs, and the loop stops
// the moment any hard cap is hit.
export async function getSubgraph(startEntityId: string, opts: GraphQueryOptions = {}): Promise<SubgraphResult> {
  const start = await prisma.entity.findUnique({ where: { id: startEntityId } });
  if (!start) throw new ApiError("NOT_FOUND", "Entitas tidak ditemukan.", 404);

  const asOfDate = opts.asOfDate ?? new Date();
  const maxDepth = clampDepth(opts.depth);

  const nodes = new Map<string, Entity>([[start.id, start]]);
  const edges = new Map<string, Relationship & { source: Entity; target: Entity }>();
  let frontier = [start.id];
  let truncated = false;
  let depthReached = 0;

  for (let depth = 0; depth < maxDepth; depth++) {
    if (frontier.length === 0) break;
    if (nodes.size >= GRAPH_MAX_NODES || edges.size >= GRAPH_MAX_EDGES) {
      truncated = true;
      break;
    }

    const batch = await prisma.relationship.findMany({
      where: { OR: [{ sourceEntityId: { in: frontier } }, { targetEntityId: { in: frontier } }] },
      include: { source: true, target: true },
    });

    const nextFrontier = new Set<string>();
    for (const rel of batch) {
      if (!passesFilters(rel, opts, asOfDate)) continue;

      if (edges.size >= GRAPH_MAX_EDGES) {
        truncated = true;
        break;
      }
      if (!nodes.has(rel.sourceEntityId) && nodes.size >= GRAPH_MAX_NODES) {
        truncated = true;
        continue;
      }
      if (!nodes.has(rel.targetEntityId) && nodes.size >= GRAPH_MAX_NODES) {
        truncated = true;
        continue;
      }

      edges.set(rel.id, rel);
      if (!nodes.has(rel.source.id)) {
        nodes.set(rel.source.id, rel.source);
        nextFrontier.add(rel.source.id);
      }
      if (!nodes.has(rel.target.id)) {
        nodes.set(rel.target.id, rel.target);
        nextFrontier.add(rel.target.id);
      }
    }

    depthReached = depth + 1;
    frontier = Array.from(nextFrontier);
  }

  return { nodes: Array.from(nodes.values()), edges: Array.from(edges.values()), truncated, depthReached };
}

export async function getNeighbors(entityId: string, opts: Omit<GraphQueryOptions, "depth"> = {}) {
  return getSubgraph(entityId, { ...opts, depth: 1 });
}

export interface PathStep {
  relationship: Relationship & { source: Entity; target: Entity };
  direction: "forward" | "backward";
}

// Bounded shortest-path BFS across ALL relationship types (undirected
// traversal — direction is recorded per edge but either direction may be
// walked), used by "how is X connected to Y" search (Section 17). Distinct
// from ownership.findOwnershipPaths, which walks only SHAREHOLDER_OF edges
// forward and is not the same traversal.
export async function findRelationshipPath(
  sourceId: string,
  targetId: string,
  opts: GraphQueryOptions = {}
): Promise<{ path: PathStep[]; truncated: boolean } | null> {
  if (sourceId === targetId) return { path: [], truncated: false };

  const asOfDate = opts.asOfDate ?? new Date();
  const maxDepth = clampDepth(opts.depth);

  const visited = new Set<string>([sourceId]);
  const queue: { entityId: string; path: PathStep[] }[] = [{ entityId: sourceId, path: [] }];
  let nodesVisited = 1;
  let truncated = false;

  while (queue.length > 0) {
    const { entityId, path } = queue.shift()!;
    if (path.length >= maxDepth) {
      truncated = true;
      continue;
    }

    const batch = await prisma.relationship.findMany({
      where: { OR: [{ sourceEntityId: entityId }, { targetEntityId: entityId }] },
      include: { source: true, target: true },
    });

    for (const rel of batch) {
      if (!passesFilters(rel, opts, asOfDate)) continue;
      const nextId = rel.sourceEntityId === entityId ? rel.targetEntityId : rel.sourceEntityId;
      if (visited.has(nextId)) continue;

      const direction: "forward" | "backward" = rel.sourceEntityId === entityId ? "forward" : "backward";
      const nextPath = [...path, { relationship: rel, direction }];
      if (nextId === targetId) {
        return { path: nextPath, truncated };
      }

      if (nodesVisited >= GRAPH_MAX_NODES) {
        truncated = true;
        continue;
      }
      visited.add(nextId);
      nodesVisited++;
      queue.push({ entityId: nextId, path: nextPath });
    }
  }

  return null;
}
