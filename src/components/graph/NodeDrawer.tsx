"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/apiClient";
import { ENTITY_TYPE_LABEL_ID, UI_TEXT_ID } from "@/lib/id";

interface EntityDetail {
  id: string;
  displayName: string;
  entityType: string;
  status: string;
  identityNumber: string | null;
  externalSystem: string | null;
}

// Section 16: clicking a node opens a detail drawer — name, type,
// relationship count, direct/indirect ownership, evidence count, external
// references — without leaving the graph canvas.
export function NodeDrawer({ entityId, onClose, onFocus }: { entityId: string; onClose: () => void; onFocus: (id: string) => void }) {
  const [entity, setEntity] = useState<EntityDetail | null>(null);
  const [relationshipCount, setRelationshipCount] = useState<number | null>(null);
  const [ownershipSummary, setOwnershipSummary] = useState<{ directCount: number; indirectRoots: number } | null>(null);

  // Keyboard-accessible close (Step 15: dialogs/drawers closeable with keyboard).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    // No setEntity(null) reset needed here — the parent renders this
    // component with key={entityId}, so a new entityId is a fresh mount
    // with state already at its null initial value.
    let cancelled = false;
    api.get<EntityDetail>(`/api/entities/${entityId}`).then((e) => !cancelled && setEntity(e));
    api.get<{ total: number }>(`/api/entities/${entityId}/relationships?includeHistory=true&limit=1`).then((r) => !cancelled && setRelationshipCount(r.total));
    api
      .get<{ directOwners: unknown[]; calculatedIndirectOwnership: unknown[] }>(`/api/entities/${entityId}/ownership`)
      .then((o) => !cancelled && setOwnershipSummary({ directCount: o.directOwners.length, indirectRoots: o.calculatedIndirectOwnership.length }));
    return () => {
      cancelled = true;
    };
  }, [entityId]);

  return (
    <div className="flex h-full w-80 shrink-0 flex-col border-l border-[var(--color-border)] bg-white p-5" role="dialog" aria-label="Detail entitas">
      <button onClick={onClose} aria-label="Tutup" className="mb-3 self-end text-[var(--color-muted)] hover:text-[var(--color-text)]">
        <X size={18} />
      </button>
      {!entity ? (
        <p className="text-sm text-[var(--color-muted)]">{UI_TEXT_ID.loading}</p>
      ) : (
        <>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{ENTITY_TYPE_LABEL_ID[entity.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? entity.entityType}</p>
          <h3 className="text-lg font-semibold text-[var(--color-text)]">{entity.displayName}</h3>
          <div className="mt-1 mb-4">
            <Badge status={entity.status} />
          </div>

          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--color-muted)]">Hubungan</dt>
              <dd>{relationshipCount ?? "…"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-muted)]">Pemilik Langsung</dt>
              <dd>{ownershipSummary?.directCount ?? "…"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-muted)]">Rantai Kepemilikan Tidak Langsung</dt>
              <dd>{ownershipSummary?.indirectRoots ?? "…"}</dd>
            </div>
            {entity.identityNumber && (
              <div className="flex justify-between">
                <dt className="text-[var(--color-muted)]">Identifier</dt>
                <dd>{entity.identityNumber}</dd>
              </div>
            )}
            {entity.externalSystem && (
              <div className="flex justify-between">
                <dt className="text-[var(--color-muted)]">Referensi Eksternal</dt>
                <dd>{entity.externalSystem}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 flex flex-col gap-2">
            <Button variant="secondary" onClick={() => onFocus(entity.id)}>
              Pusatkan Peta di Sini
            </Button>
            <Link href={`/entities/${entity.id}`}>
              <Button className="w-full justify-center">Buka Detail Entitas</Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
