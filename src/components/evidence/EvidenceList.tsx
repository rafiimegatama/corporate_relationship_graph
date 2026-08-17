"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ClientApiError } from "@/lib/apiClient";
import { RELATIONSHIP_TYPE_LABEL_ID, UI_TEXT_ID } from "@/lib/id";

interface RelationshipRef {
  id: string;
  relationshipType: string;
  source: { displayName: string };
  target: { displayName: string };
}

export interface EvidenceItem {
  id: string;
  documentReference: string | null;
  documentType: string | null;
  documentNumber: string | null;
  documentDate: string | Date | null;
  pageNumber: number | null;
  externalSystem: string | null;
  externalUrl: string | null;
  verificationStatus: string;
  notes: string | null;
  createdAt: string | Date;
  relationship?: RelationshipRef;
}

function formatDate(d: string | Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

// Shared by the entity detail "Evidence" tab, the relationship detail
// page, and the global /evidence queue — one rendering + one verify/reject
// action implementation (Section 19/20), not reimplemented per screen.
export function EvidenceList({
  items,
  canVerify,
  showRelationshipContext = false,
  onChanged,
}: {
  items: EvidenceItem[];
  canVerify: boolean;
  showRelationshipContext?: boolean;
  onChanged?: () => void;
}) {
  const { showToast } = useToast();
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  // Always refresh the current route after a mutation so the server-rendered
  // evidence badge/actions update in place (previously only the /evidence
  // queue passed onChanged; the relationship + entity detail pages left a
  // stale "Verify" button visible after verifying). onChanged is still
  // called for any caller that needs extra behaviour on top.
  function afterChange() {
    router.refresh();
    onChanged?.();
  }

  async function handleVerify(id: string) {
    setBusyId(id);
    try {
      await api.post(`/api/evidence/${id}/verify`);
      showToast("Bukti berhasil diverifikasi.");
      afterChange();
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Bukti tidak dapat diverifikasi.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    const reason = window.prompt("Alasan menolak bukti ini:");
    if (!reason) return;
    setBusyId(id);
    try {
      await api.post(`/api/evidence/${id}/reject`, { reason });
      showToast("Bukti ditolak.");
      afterChange();
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Bukti tidak dapat ditolak.", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return <p className="text-sm text-[var(--color-muted)]">{UI_TEXT_ID.evidence.empty}</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-[var(--color-text)]">
                {item.documentReference ?? item.documentType ?? "Bukti tanpa judul"}
                {item.documentNumber ? ` No. ${item.documentNumber}` : ""}
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                {formatDate(item.documentDate)}
                {item.pageNumber ? ` · hal. ${item.pageNumber}` : ""}
                {item.externalSystem ? ` · ${item.externalSystem}` : ""}
              </p>
              {showRelationshipContext && item.relationship && (
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  <Link href={`/relationships/${item.relationship.id}`} className="text-[var(--color-primary)] hover:underline">
                    {item.relationship.source.displayName} — {RELATIONSHIP_TYPE_LABEL_ID[item.relationship.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABEL_ID] ?? item.relationship.relationshipType} —{" "}
                    {item.relationship.target.displayName}
                  </Link>
                </p>
              )}
              {item.notes && <p className="mt-1 text-xs text-[var(--color-muted)]">{item.notes}</p>}
              {item.externalUrl && (
                <a href={item.externalUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-[var(--color-primary)] hover:underline">
                  Lihat Bukti
                </a>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <Badge status={item.verificationStatus} />
              {canVerify && item.verificationStatus === "UNVERIFIED" && (
                <div className="flex gap-1.5">
                  <Button variant="secondary" className="px-2 py-1 text-xs" disabled={busyId === item.id} onClick={() => handleVerify(item.id)}>
                    Verifikasi
                  </Button>
                  <Button variant="danger" className="px-2 py-1 text-xs" disabled={busyId === item.id} onClick={() => handleReject(item.id)}>
                    Tolak
                  </Button>
                </div>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
