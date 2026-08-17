// Bounded graph traversal (Section 10). Every traversal entry point
// (getSubgraph, getNeighbors, findRelationshipPath, ownership path search)
// must clamp against these — no endpoint may load the full graph.

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// Hard ceilings — env vars (Section 27 "environment configuration") may
// lower these for a given deployment but never raise them past the hard
// cap, so a misconfigured .env can't accidentally re-enable unbounded
// traversal.
const HARD_MAX_DEPTH = 6;
const HARD_MAX_NODES = 500;
const HARD_MAX_EDGES = 1000;

export const GRAPH_MAX_DEPTH = Math.min(envInt("GRAPH_MAX_DEPTH", 4), HARD_MAX_DEPTH);
export const GRAPH_MAX_NODES = Math.min(envInt("GRAPH_MAX_NODES", 200), HARD_MAX_NODES);
export const GRAPH_MAX_EDGES = Math.min(envInt("GRAPH_MAX_EDGES", 500), HARD_MAX_EDGES);

export function clampDepth(requested: number | undefined, fallback = GRAPH_MAX_DEPTH): number {
  if (requested === undefined || !Number.isFinite(requested)) return fallback;
  return Math.max(1, Math.min(requested, HARD_MAX_DEPTH));
}
