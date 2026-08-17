# Graph Model

The graph is a *view* computed on demand from the `entity`/`relationship` tables — there is no
separate graph store, no materialized adjacency table, and no caching layer that could drift from
the relational source of truth (`CLAUDE.md`, top).

## Traversal is always bounded (Section 10)

Every traversal entry point goes through `src/lib/services/graph.ts` (`getSubgraph`,
`getNeighbors`, `findRelationshipPath`) or `src/lib/services/ownership.ts`
(`calculateIndirectOwnership`, `findOwnershipPaths`), all of which respect the caps in
`src/lib/graphLimits.ts`:

| Limit | Default | Hard ceiling | Configurable via |
|---|---|---|---|
| Max depth | 4 | 6 | `GRAPH_MAX_DEPTH` env var |
| Max nodes | 200 | 500 | `GRAPH_MAX_NODES` env var |
| Max edges | 500 | 1000 | `GRAPH_MAX_EDGES` env var |

Env vars can only *lower* the effective limit, never raise it past the hard ceiling
(`Math.min(envValue, HARD_MAX)` in `graphLimits.ts`) — a misconfigured `.env` cannot accidentally
re-enable unbounded traversal.

When a traversal hits a limit, the response includes `truncated: true` rather than silently
returning a partial result that looks complete. The Graph Explorer UI surfaces this as a visible
warning banner, not a hidden truncation (Section 26: no silent data loss).

## Algorithm

`getSubgraph` is a level-by-level bounded BFS in both directions (an entity's relationships as
both source and target) from a starting entity:

1. Start with the focus entity as the sole frontier node.
2. At each depth level, fetch all relationships touching any frontier node in a single query.
3. Apply verification-status and temporal filters (see below).
4. Add newly-discovered nodes/edges, stopping immediately if the node or edge cap is reached.
5. The next level's frontier is exactly the newly-discovered nodes — already-visited nodes are
   never re-expanded, which is what makes cycles and duplicate paths safe (see tests below).

`findRelationshipPath` (used by "how is X connected to Y" search) is a standard bounded BFS
shortest-path search across *any* relationship type, in *either* direction, with the same node
cap and a visited-set that prevents revisiting a node — cycles cannot cause infinite loops.

Both are verified against a real database in `tests/graph.test.ts`: depth-1 vs depth-2 reach,
cycle handling (A -> B -> C -> A doesn't loop or duplicate), duplicate-path handling (two edges
between the same pair of nodes don't duplicate the node), and an explicit depth clamp on a long
chain.

## Filtering applied during traversal

- **Temporal**: `isRelationshipActiveAt()` (the one canonical predicate, `src/lib/temporal.ts`),
  evaluated against the caller-supplied `asOfDate` (default: now).
- **Verification status**: by default, `REJECTED` and `SUPERSEDED` relationships are excluded
  (permanently historical); callers can explicitly request specific statuses instead (used by the
  "include historical" toggle and the verification-status filter chips in Graph Explorer).
- **Relationship type**: optional allow-list, used by the Graph Explorer's type filter chips.

## Ownership traversal is a separate, narrower walk

`calculateIndirectOwnership`/`findOwnershipPaths` walk *only* `SHAREHOLDER_OF` edges (the only
type marked `ownershipTraversalParticipant: true` in `RELATIONSHIP_TYPE_RULES`), with the same
depth/node bound, cycle-safe via a path-local visited check (never revisit a source entity already
in the current path). This is intentionally a different traversal from the generic
`findRelationshipPath` — see `docs/OWNERSHIP_CALCULATION.md` for why ownership percentages
specifically must not be computed by walking arbitrary relationship types.
