"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RelationshipActions } from "@/components/relationships/RelationshipActions";
import { EvidenceList, type EvidenceItem } from "@/components/evidence/EvidenceList";
import { hasPermission } from "@/lib/permissions";
import { api } from "@/lib/apiClient";

interface EdgeData {
  id: string;
  relationshipType: string;
  status: string;
  ownershipPercentage: number | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  source: { id: string; displayName: string };
  target: { id: string; displayName: string };
}

// Section 16: clicking an edge opens a relationship drawer — source,
// target, type, ownership, effective period, verification, evidence, all
// without leaving the canvas. Reuses RelationshipActions/EvidenceList so
// verify/reject/evidence behave identically here and on the full
// relationship detail page (one implementation, not a graph-only copy).
export function EdgeDrawer({ edge, role, onClose }: { edge: EdgeData; role: string; onClose: () => void }) {
  const [evidence, setEvidence] = useState<EvidenceItem[] | null>(null);

  // No setEvidence(null) reset needed here — the parent renders this
  // component with key={edge.id}, so a new edge is a fresh mount with
  // state already at its null initial value.
  useEffect(() => {
    api.get<EvidenceItem[]>(`/api/relationships/${edge.id}/evidence`).then(setEvidence);
  }, [edge.id]);

  return (
    <div className="flex h-full w-96 shrink-0 flex-col overflow-y-auto border-l border-[var(--color-border)] bg-white p-5">
      <button onClick={onClose} className="mb-3 self-end text-[var(--color-muted)] hover:text-[var(--color-text)]">
        <X size={18} />
      </button>

      <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{edge.relationshipType.replace(/_/g, " ")}</p>
      <h3 className="text-base font-semibold text-[var(--color-text)]">
        {edge.source.displayName} → {edge.target.displayName}
      </h3>
      <div className="mt-2 mb-4 flex flex-wrap items-center gap-2 text-sm">
        <Badge status={edge.status} />
        {edge.ownershipPercentage !== null && <span className="text-[var(--color-muted)]">{edge.ownershipPercentage}%</span>}
        <span className="text-xs text-[var(--color-muted)]">
          {new Date(edge.effectiveFrom).toLocaleDateString("en-GB")} – {edge.effectiveTo ? new Date(edge.effectiveTo).toLocaleDateString("en-GB") : "Present"}
        </span>
      </div>

      <RelationshipActions
        relationshipId={edge.id}
        status={edge.status}
        canEdit={hasPermission(role, "EDIT")}
        canVerify={hasPermission(role, "VERIFY")}
        canSupersede={hasPermission(role, "SUPERSEDE")}
      />

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-[var(--color-text)]">Evidence</p>
        {evidence === null ? <p className="text-sm text-[var(--color-muted)]">Loading...</p> : <EvidenceList items={evidence} canVerify={hasPermission(role, "VERIFY")} />}
      </div>

      <Link href={`/relationships/${edge.id}`} className="mt-5">
        <Button variant="secondary" className="w-full justify-center">
          Open Full Detail
        </Button>
      </Link>
    </div>
  );
}
