"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeMouseHandler,
  type EdgeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { EntityNode } from "./EntityNode";
import { NodeDrawer } from "./NodeDrawer";
import { EdgeDrawer } from "./EdgeDrawer";
import { layoutWithDagre } from "./dagreLayout";
import { EntityPicker } from "@/components/entities/EntityPicker";
import { RELATIONSHIP_TYPES, RELATIONSHIP_STATUSES } from "@/lib/enums";
import { api } from "@/lib/apiClient";

interface EntityOption {
  id: string;
  displayName: string;
  entityType: string;
}

interface GraphEntity {
  id: string;
  displayName: string;
  entityType: string;
  status: string;
}

interface GraphRelationship {
  id: string;
  relationshipType: string;
  status: string;
  ownershipPercentage: number | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  source: GraphEntity;
  target: GraphEntity;
}

interface SubgraphResponse {
  nodes: GraphEntity[];
  edges: GraphRelationship[];
  truncated: boolean;
  depthReached: number;
}

const EDGE_COLOR: Record<string, string> = {
  VERIFIED: "#16a34a",
  UNVERIFIED: "#d97706",
  UNDER_REVIEW: "#4338ca",
  REJECTED: "#dc2626",
  SUPERSEDED: "#94a3b8",
};

const nodeTypes = { entity: EntityNode };

export function GraphExplorer({ initialFocusId, role }: { initialFocusId?: string; role: string }) {
  const [focus, setFocus] = useState<EntityOption | null>(null);
  const [depth, setDepth] = useState(2);
  const [asOfDate, setAsOfDate] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [rawEdges, setRawEdges] = useState<GraphRelationship[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphRelationship | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    if (initialFocusId) {
      api.get<{ id: string; displayName: string; entityType: string }>(`/api/entities/${initialFocusId}`).then((e) => setFocus(e));
    }
  }, [initialFocusId]);

  const loadGraph = useCallback(
    async (entityId: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ depth: String(depth) });
        if (asOfDate) params.set("asOfDate", asOfDate);
        if (selectedTypes.length > 0) params.set("relationshipTypes", selectedTypes.join(","));
        if (selectedStatuses.length > 0) params.set("statuses", selectedStatuses.join(","));
        const result = await api.get<SubgraphResponse>(`/api/graph/${entityId}?${params.toString()}`);

        const flowNodes: Node[] = result.nodes.map((n) => ({
          id: n.id,
          type: "entity",
          position: { x: 0, y: 0 },
          data: { displayName: n.displayName, entityType: n.entityType, status: n.status },
        }));
        const flowEdges: Edge[] = result.edges.map((e) => ({
          id: e.id,
          source: e.source.id,
          target: e.target.id,
          type: "smoothstep",
          animated: e.status === "UNDER_REVIEW",
          style: { stroke: EDGE_COLOR[e.status] ?? "#94a3b8", strokeDasharray: e.status === "REJECTED" || e.status === "SUPERSEDED" ? "4 3" : undefined },
          label: `${e.relationshipType.replace(/_/g, " ")}${e.ownershipPercentage !== null ? ` ${e.ownershipPercentage}%` : ""}`,
          labelStyle: { fontSize: 10, fill: "#334155" },
          labelBgStyle: { fill: "#f8fafc" },
        }));

        setNodes(layoutWithDagre(flowNodes, flowEdges));
        setEdges(flowEdges);
        setRawEdges(result.edges);
        setTruncated(result.truncated);
      } finally {
        setLoading(false);
      }
    },
    [depth, asOfDate, selectedTypes, selectedStatuses, setNodes, setEdges]
  );

  // Genuine "fetch data when dependencies change" effect (React's own
  // documented valid use of useEffect), not a derived-state anti-pattern —
  // it must refetch on the focus entity AND on any of the four filter
  // controls (depth/asOfDate/type/status, all folded into the loadGraph
  // useCallback dependency array above). loadGraph's first line calls
  // setLoading(true), which is what react-hooks/set-state-in-effect flags;
  // there's no derived-state equivalent for "refetch from five independent
  // pieces of state," so this is disabled here rather than restructured.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (focus) loadGraph(focus.id);
  }, [focus, loadGraph]);

  const handleNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedEdge(null);
    setSelectedNodeId(node.id);
  }, []);

  const handleEdgeClick: EdgeMouseHandler = useCallback(
    (_, edge) => {
      setSelectedNodeId(null);
      const full = rawEdges.find((e) => e.id === edge.id) ?? null;
      setSelectedEdge(full);
    },
    [rawEdges]
  );

  const toggleType = (t: string) => setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const toggleStatus = (s: string) => setSelectedStatuses((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const selectedEdgeData = useMemo(() => {
    if (!selectedEdge) return null;
    return {
      id: selectedEdge.id,
      relationshipType: selectedEdge.relationshipType,
      status: selectedEdge.status,
      ownershipPercentage: selectedEdge.ownershipPercentage,
      effectiveFrom: selectedEdge.effectiveFrom,
      effectiveTo: selectedEdge.effectiveTo,
      source: selectedEdge.source,
      target: selectedEdge.target,
    };
  }, [selectedEdge]);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <div className="w-64">
          <EntityPicker label="Focus entity" value={focus} onChange={setFocus} />
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Depth
          <select className="input w-24" value={depth} onChange={(e) => setDepth(parseInt(e.target.value, 10))}>
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          As of date
          <input className="input w-40" type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
        </label>
        <div className="flex flex-col gap-1 text-sm">
          <span>Relationship types</span>
          <div className="flex max-w-md flex-wrap gap-1.5">
            {RELATIONSHIP_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleType(t)}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  selectedTypes.includes(t) || selectedTypes.length === 0
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-muted)]"
                }`}
              >
                {t.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <span>Verification</span>
          <div className="flex flex-wrap gap-1.5">
            {RELATIONSHIP_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggleStatus(s)}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  selectedStatuses.includes(s) ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]" : "border-[var(--color-border)] text-[var(--color-muted)]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        {focus && (
          <button onClick={() => loadGraph(focus.id)} className="ml-auto text-xs text-[var(--color-primary)] hover:underline">
            Refresh
          </button>
        )}
      </div>

      {truncated && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-4 py-2 text-xs text-[var(--color-warning)]">
          This graph hit the bounded traversal limit (depth/node/edge cap) — not every connected entity is shown. Narrow the
          filters or focus on a more specific entity.
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)]">
        <div className="graph-canvas relative flex-1 bg-white">
          {!focus ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">
              Search for an entity above to explore its relationship graph.
            </div>
          ) : loading ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">Loading graph...</div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={handleNodeClick}
              onEdgeClick={handleEdgeClick}
              nodeTypes={nodeTypes}
              fitView
              minZoom={0.1}
            >
              <Background />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable />
            </ReactFlow>
          )}
        </div>

        {/* key={entityId/edge.id} makes React remount the drawer on selection
            change instead of the drawer resetting its own state in an
            effect — the recommended pattern (React docs: "Resetting state
            when a prop changes") and what lets NodeDrawer/EdgeDrawer's data
            fetch run in a plain effect without a companion setState(null)
            reset call. */}
        {selectedNodeId && (
          <NodeDrawer key={selectedNodeId} entityId={selectedNodeId} onClose={() => setSelectedNodeId(null)} onFocus={(id) => api.get<EntityOption>(`/api/entities/${id}`).then(setFocus)} />
        )}
        {selectedEdgeData && <EdgeDrawer key={selectedEdgeData.id} edge={selectedEdgeData} role={role} onClose={() => setSelectedEdge(null)} />}
      </div>
    </div>
  );
}
