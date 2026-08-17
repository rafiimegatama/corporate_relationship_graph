import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/requireSession";
import { getRelationship } from "@/lib/services/relationship";
import { hasPermission } from "@/lib/permissions";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { RelationshipActions } from "@/components/relationships/RelationshipActions";
import { EvidenceList } from "@/components/evidence/EvidenceList";
import { AddEvidenceForm } from "@/components/evidence/AddEvidenceForm";
import { RELATIONSHIP_TYPE_LABEL_ID, VERIFICATION_SCOPE_NOTE_ID } from "@/lib/id";

export const dynamic = "force-dynamic";

function formatDate(d: Date | null): string {
  if (!d) return "sekarang";
  return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

export default async function RelationshipDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await requireSession();
  const relationship = await getRelationship(params.id).catch(() => null);
  if (!relationship) notFound();

  const canEdit = hasPermission(session.role, "EDIT");
  const canVerify = hasPermission(session.role, "VERIFY");
  const canSupersede = hasPermission(session.role, "SUPERSEDE");
  const typeLabel = RELATIONSHIP_TYPE_LABEL_ID[relationship.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABEL_ID] ?? relationship.relationshipType;

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">Detail Hubungan</p>

        {/* Source -> relationship type -> target, read top-to-bottom, so
            direction is never ambiguous the way a bare graph edge can be
            (Step 6: "never require the user to interpret graph edges
            manually"). Both entities link back to their profile. */}
        <div className="mt-2 flex flex-col items-start gap-1">
          <Link href={`/entities/${relationship.source.id}`} className="text-lg font-semibold text-[var(--color-primary)] hover:underline">
            {relationship.source.displayName}
          </Link>
          <span className="pl-1 text-sm text-[var(--color-muted)]">↓ {typeLabel}</span>
          <Link href={`/entities/${relationship.target.id}`} className="text-lg font-semibold text-[var(--color-primary)] hover:underline">
            {relationship.target.displayName}
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Badge status={relationship.status} />
          {relationship.ownershipPercentage !== null && (
            <span className="text-sm text-[var(--color-muted)]">Persentase: {relationship.ownershipPercentage.toString()}%</span>
          )}
          <span className="text-sm text-[var(--color-muted)]">
            Berlaku {formatDate(relationship.effectiveFrom)} – {formatDate(relationship.effectiveTo)}
          </span>
        </div>
      </div>

      {relationship.status === "REJECTED" && relationship.rejectedReason && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]">
          Ditolak: {relationship.rejectedReason}
        </div>
      )}
      {relationship.supersedes && (
        <div className="rounded-[var(--radius-control)] bg-slate-100 px-4 py-3 text-sm text-[var(--color-muted)]">
          Menggantikan{" "}
          <Link href={`/relationships/${relationship.supersedes.id}`} className="text-[var(--color-primary)] hover:underline">
            hubungan sebelumnya
          </Link>{" "}
          ({formatDate(relationship.supersedes.effectiveFrom)} – {formatDate(relationship.supersedes.effectiveTo)}).
        </div>
      )}
      {relationship.supersededBy && (
        <div className="rounded-[var(--radius-control)] bg-slate-100 px-4 py-3 text-sm text-[var(--color-muted)]">
          Telah digantikan oleh{" "}
          <Link href={`/relationships/${relationship.supersededBy.id}`} className="text-[var(--color-primary)] hover:underline">
            hubungan yang lebih baru
          </Link>
          .
        </div>
      )}

      {relationship.notes && (
        <Card>
          <CardHeader title="Catatan" />
          <p className="text-sm text-[var(--color-muted)]">{relationship.notes}</p>
        </Card>
      )}

      <Card>
        <CardHeader title="Status Verifikasi" />
        <p className="mb-3 text-xs text-[var(--color-muted)]">{VERIFICATION_SCOPE_NOTE_ID}</p>
        <RelationshipActions relationshipId={relationship.id} status={relationship.status} canEdit={canEdit} canVerify={canVerify} canSupersede={canSupersede} />
        {relationship.verifiedBy && (
          <p className="mt-3 text-xs text-[var(--color-muted)]">
            {relationship.status === "REJECTED" ? "Ditolak" : "Diverifikasi"} oleh {relationship.verifiedBy}
            {relationship.verifiedAt ? ` pada ${formatDate(relationship.verifiedAt)}` : ""}.
          </p>
        )}
      </Card>

      <Card>
        <CardHeader title="Bukti Pendukung" action={canEdit ? <AddEvidenceForm relationshipId={relationship.id} /> : undefined} />
        <EvidenceList items={relationship.evidence} canVerify={canVerify} />
      </Card>
    </div>
  );
}
