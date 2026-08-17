import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/requireSession";
import { findEntity, findPossibleDuplicates } from "@/lib/services/entity";
import { findRelationships, getEntityHistory } from "@/lib/services/relationship";
import { calculateDirectOwnership, calculateIndirectOwnership } from "@/lib/services/ownership";
import { getEvidenceForEntity } from "@/lib/services/evidence";
import { hasPermission } from "@/lib/permissions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EntityDetailTabs } from "@/components/entities/EntityDetailTabs";
import { DuplicateBanner } from "@/components/entities/DuplicateBanner";
import { ENTITY_TYPE_LABEL_ID } from "@/lib/id";

export const dynamic = "force-dynamic";

export default async function EntityDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await requireSession();
  const entity = await findEntity(params.id).catch(() => null);
  if (!entity) notFound();

  const [relationshipsResult, direct, indirect, evidence, history, duplicates] = await Promise.all([
    findRelationships({ entityId: entity.id, includeHistory: true, limit: 500 }),
    calculateDirectOwnership(entity.id),
    calculateIndirectOwnership(entity.id),
    getEvidenceForEntity(entity.id),
    getEntityHistory(entity.id),
    entity.status === "ACTIVE" ? findPossibleDuplicates(entity.displayName, entity.id) : Promise.resolve([]),
  ]);

  const canVerify = hasPermission(session.role, "VERIFY");
  const canMerge = hasPermission(session.role, "MERGE");
  const canEdit = hasPermission(session.role, "EDIT");

  // RINGKASAN counts (P0 Step 5): current (non-historical) relationships
  // only — REJECTED/SUPERSEDED are permanently historical, not part of
  // "how many relationships does this entity currently have."
  const currentRelationships = relationshipsResult.items.filter((r) => r.status !== "REJECTED" && r.status !== "SUPERSEDED");
  const verifiedCount = currentRelationships.filter((r) => r.status === "VERIFIED").length;
  const pendingCount = currentRelationships.filter((r) => r.status === "UNVERIFIED" || r.status === "UNDER_REVIEW").length;

  return (
    <div className="flex flex-col gap-5">
      {entity.status === "MERGED" && entity.mergedIntoEntityId && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-4 py-3 text-sm text-[var(--color-warning)]">
          Entitas ini telah digabungkan. Lihat{" "}
          <Link href={`/entities/${entity.mergedIntoEntityId}`} className="underline">
            entitas utama
          </Link>{" "}
          sebagai gantinya.
        </div>
      )}

      {duplicates.length > 0 && <DuplicateBanner entityId={entity.id} suggestions={duplicates} canMerge={canMerge} />}

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{ENTITY_TYPE_LABEL_ID[entity.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? entity.entityType}</p>
          <h1 className="text-xl font-semibold text-[var(--color-text)]">{entity.displayName}</h1>
          {entity.legalName && <p className="text-sm text-[var(--color-muted)]">{entity.legalName}</p>}
          <div className="mt-2 flex items-center gap-2">
            <Badge status={entity.status} />
            {entity.identityNumber && <span className="text-xs text-[var(--color-muted)]">Identifier: {entity.identityNumber}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/graph?focus=${entity.id}`}>
            <Button variant="secondary">Lihat Peta Hubungan</Button>
          </Link>
          {canEdit && (
            <Link href={`/entities/${entity.id}/edit`}>
              <Button variant="secondary">Ubah</Button>
            </Link>
          )}
        </div>
      </div>

      {/* RINGKASAN — the three numbers a notary staffer checks first
          (Step 5 mockup): total current relationships, how many are
          verified, and how many still need attention. */}
      <div className="grid grid-cols-3 gap-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Hubungan</p>
          <p className="text-xl font-semibold text-[var(--color-text)]">{currentRelationships.length}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Terverifikasi</p>
          <p className="text-xl font-semibold text-[var(--color-success)]">{verifiedCount}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Perlu Diverifikasi</p>
          <p className="text-xl font-semibold text-[var(--color-warning)]">{pendingCount}</p>
        </div>
      </div>

      <EntityDetailTabs
        entity={entity}
        relationships={relationshipsResult.items}
        directOwners={direct}
        indirectSummaries={indirect.summaries}
        ownershipTruncated={indirect.truncated}
        evidence={evidence}
        historyEntries={history.auditEntries}
        canVerify={canVerify}
      />
    </div>
  );
}
