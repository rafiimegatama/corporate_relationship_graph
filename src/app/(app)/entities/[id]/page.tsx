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

  return (
    <div className="flex flex-col gap-5">
      {entity.status === "MERGED" && entity.mergedIntoEntityId && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-4 py-3 text-sm text-[var(--color-warning)]">
          This entity has been merged. See the{" "}
          <Link href={`/entities/${entity.mergedIntoEntityId}`} className="underline">
            canonical entity
          </Link>{" "}
          instead.
        </div>
      )}

      {duplicates.length > 0 && <DuplicateBanner entityId={entity.id} suggestions={duplicates} canMerge={canMerge} />}

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{entity.entityType.replace(/_/g, " ")}</p>
          <h1 className="text-xl font-semibold text-[var(--color-text)]">{entity.displayName}</h1>
          {entity.legalName && <p className="text-sm text-[var(--color-muted)]">{entity.legalName}</p>}
          <div className="mt-2 flex items-center gap-2">
            <Badge status={entity.status} />
            {entity.identityNumber && <span className="text-xs text-[var(--color-muted)]">ID: {entity.identityNumber}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/graph?focus=${entity.id}`}>
            <Button variant="secondary">View Graph</Button>
          </Link>
          {canEdit && (
            <Link href={`/entities/${entity.id}/edit`}>
              <Button variant="secondary">Edit</Button>
            </Link>
          )}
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
