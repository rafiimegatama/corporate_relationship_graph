import { Handle, Position } from "@xyflow/react";
import { Users, Building2, Landmark, HeartHandshake, Shield, Boxes, type LucideIcon } from "lucide-react";
import { ENTITY_TYPE_LABEL_ID } from "@/lib/id";

// Node type is visually distinguishable by an icon + accent color
// (Section 16) — not by color alone, so it still reads for colorblind
// users and in a quick B&W screenshot.
const TYPE_META: Record<string, { icon: LucideIcon; color: string }> = {
  PERSON: { icon: Users, color: "#2563eb" },
  COMPANY: { icon: Building2, color: "#7c3aed" },
  LEGAL_ENTITY: { icon: Landmark, color: "#7c3aed" },
  ORGANIZATION: { icon: Boxes, color: "#0891b2" },
  FOUNDATION: { icon: HeartHandshake, color: "#059669" },
  ASSOCIATION: { icon: Boxes, color: "#059669" },
  TRUST: { icon: Shield, color: "#b45309" },
  OTHER: { icon: Boxes, color: "#64748b" },
};

export function EntityNode({ data, selected }: { data: { displayName: string; entityType: string; status: string }; selected: boolean }) {
  const meta = TYPE_META[data.entityType] ?? TYPE_META.OTHER;
  const Icon = meta.icon;
  const typeLabel = ENTITY_TYPE_LABEL_ID[data.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? data.entityType;

  return (
    <div
      // Accessible textual alternative for the node (Step 15), e.g. "PT ABC
      // Indonesia, badan hukum". Relationship count is deliberately omitted
      // here — computing it per node in a rendered subgraph would mean an
      // extra query per node, not just per drawer open.
      aria-label={`${data.displayName}, ${typeLabel}`}
      className="flex items-center gap-2 rounded-[10px] border bg-white px-3 py-2 shadow-sm"
      style={{
        borderColor: selected ? meta.color : "var(--color-border)",
        borderWidth: selected ? 2 : 1,
        opacity: data.status === "INACTIVE" ? 0.55 : 1,
        width: 190,
      }}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full" style={{ background: `${meta.color}1a`, color: meta.color }}>
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-[var(--color-text)]">{data.displayName}</p>
        <p className="truncate text-[10px] text-[var(--color-muted)]">{typeLabel}</p>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  );
}
