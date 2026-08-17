"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EntityNode } from "./EntityNode";
import { NodeDrawer } from "./NodeDrawer";
import { EdgeDrawer } from "./EdgeDrawer";
import { layoutWithDagre } from "./dagreLayout";
import { EntityPicker } from "@/components/entities/EntityPicker";
import { RELATIONSHIP_TYPES, RELATIONSHIP_STATUSES } from "@/lib/enums";
import { RELATIONSHIP_TYPE_LABEL_SHORT_ID, RELATIONSHIP_STATUS_LABEL_ID, UI_TEXT_ID } from "@/lib/id";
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
const DEFAULT_DEPTH = 2;

export function GraphExplorer({ initialFocusId, role }: { initialFocusId?: string; role: string }) {
  const [focus, setFocus] = useState<EntityOption | null>(null);
  const [depth, setDepth] = useState(DEFAULT_DEPTH);
  const [asOfDate, setAsOfDate] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [rawEdges, setRawEdges] = useState<GraphRelationship[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphRelationship | null>(null);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);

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
          label: `${RELATIONSHIP_TYPE_LABEL_SHORT_ID[e.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABEL_SHORT_ID] ?? e.relationshipType}${e.ownershipPercentage !== null ? ` ${e.ownershipPercentage}%` : ""}`,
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

  const filtersActive = selectedTypes.length > 0 || selectedStatuses.length > 0 || Boolean(asOfDate);

  function resetFilters() {
    setSelectedTypes([]);
    setSelectedStatuses([]);
    setAsOfDate("");
    setDepth(DEFAULT_DEPTH);
  }

  const activeFilterLabels = [
    ...selectedTypes.map((t) => RELATIONSHIP_TYPE_LABEL_SHORT_ID[t as keyof typeof RELATIONSHIP_TYPE_LABEL_SHORT_ID] ?? t),
    ...selectedStatuses.map((s) => RELATIONSHIP_STATUS_LABEL_ID[s as keyof typeof RELATIONSHIP_STATUS_LABEL_ID] ?? s),
    ...(asOfDate ? [`Per ${asOfDate}`] : []),
  ];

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
          <EntityPicker label="Entitas Fokus" value={focus} onChange={setFocus} />
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Kedalaman
          <select className="input w-24" value={depth} onChange={(e) => setDepth(parseInt(e.target.value, 10))} aria-label="Kedalaman penelusuran">
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Per Tanggal
          <input className="input w-40" type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} aria-label="Tampilkan data per tanggal" />
        </label>
        <fieldset className="flex flex-col gap-1 text-sm">
          <legend>Jenis Hubungan</legend>
          <div className="flex max-w-md flex-wrap gap-1.5">
            {RELATIONSHIP_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={selectedTypes.includes(t)}
                onClick={() => toggleType(t)}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  selectedTypes.includes(t) || selectedTypes.length === 0
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-muted)]"
                }`}
              >
                {RELATIONSHIP_TYPE_LABEL_SHORT_ID[t]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1 text-sm">
          <legend>Status Verifikasi</legend>
          <div className="flex flex-wrap gap-1.5">
            {RELATIONSHIP_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={selectedStatuses.includes(s)}
                onClick={() => toggleStatus(s)}
                className={`rounded-full border px-2 py-0.5 text-xs ${
                  selectedStatuses.includes(s) ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]" : "border-[var(--color-border)] text-[var(--color-muted)]"
                }`}
              >
                {RELATIONSHIP_STATUS_LABEL_ID[s]}
              </button>
            ))}
          </div>
        </fieldset>
        {filtersActive && (
          <Button variant="ghost" onClick={resetFilters} className="text-xs">
            {UI_TEXT_ID.graph.resetFilter}
          </Button>
        )}
        {focus && (
          <button onClick={() => loadGraph(focus.id)} className="ml-auto text-xs text-[var(--color-primary)] hover:underline">
            Muat Ulang
          </button>
        )}
      </div>

      {filtersActive && (
        <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
          <span className="font-medium text-[var(--color-text)]">{UI_TEXT_ID.graph.activeFilters}:</span>
          {activeFilterLabels.join(" · ")}
          <button onClick={resetFilters} className="text-[var(--color-primary)] hover:underline">
            {UI_TEXT_ID.graph.clearAll}
          </button>
        </div>
      )}

      {truncated && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-4 py-2 text-xs text-[var(--color-warning)]">
          Peta ini mencapai batas penelusuran (kedalaman/jumlah entitas) — tidak semua entitas terhubung ditampilkan. Persempit
          filter atau fokuskan ke entitas yang lebih spesifik.
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)]">
        <div className="graph-canvas relative flex-1 bg-white">
          {!focus ? (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-center text-sm text-[var(--color-muted)]">
              <p>{UI_TEXT_ID.graph.empty}</p>
              <p>{UI_TEXT_ID.graph.emptyHint}</p>
            </div>
          ) : loading ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">{UI_TEXT_ID.loading}</div>
          ) : nodes.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">{UI_TEXT_ID.graph.empty}</div>
          ) : (
            <>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={handleNodeClick}
                onEdgeClick={handleEdgeClick}
                onInit={(instance) => {
                  reactFlowInstance.current = instance;
                }}
                nodeTypes={nodeTypes}
                fitView
                minZoom={0.1}
              >
                <Background />
                <Controls showInteractive={false} />
                <MiniMap pannable zoomable />
              </ReactFlow>
              <button
                onClick={() => reactFlowInstance.current?.fitView()}
                aria-label={UI_TEXT_ID.graph.resetView}
                title={UI_TEXT_ID.graph.resetView}
                className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-xs text-[var(--color-text)] shadow-sm hover:bg-slate-50"
              >
                <Maximize2 size={13} />
                {UI_TEXT_ID.graph.resetView}
              </button>
            </>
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
