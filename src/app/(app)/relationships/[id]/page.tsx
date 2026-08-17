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

export const dynamic = "force-dynamic";

function formatDate(d: Date | null): string {
  if (!d) return "Present";
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function RelationshipDetailPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise;
  const session = await requireSession();
  const relationship = await getRelationship(params.id).catch(() => null);
  if (!relationship) notFound();

  const canEdit = hasPermission(session.role, "EDIT");
  const canVerify = hasPermission(session.role, "VERIFY");
  const canSupersede = hasPermission(session.role, "SUPERSEDE");

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">{relationship.relationshipType.replace(/_/g, " ")}</p>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">
          <Link href={`/entities/${relationship.source.id}`} className="text-[var(--color-primary)] hover:underline">
            {relationship.source.displayName}
          </Link>{" "}
          →{" "}
          <Link href={`/entities/${relationship.target.id}`} className="text-[var(--color-primary)] hover:underline">
            {relationship.target.displayName}
          </Link>
        </h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge status={relationship.status} />
          {relationship.ownershipPercentage !== null && (
            <span className="text-sm text-[var(--color-muted)]">{relationship.ownershipPercentage.toString()}% ownership</span>
          )}
          <span className="text-sm text-[var(--color-muted)]">
            {formatDate(relationship.effectiveFrom)} – {formatDate(relationship.effectiveTo)}
          </span>
        </div>
      </div>

      {relationship.status === "REJECTED" && relationship.rejectedReason && (
        <div className="rounded-[var(--radius-control)] bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]">
          Rejected: {relationship.rejectedReason}
        </div>
      )}
      {relationship.supersedes && (
        <div className="rounded-[var(--radius-control)] bg-slate-100 px-4 py-3 text-sm text-[var(--color-muted)]">
          Supersedes{" "}
          <Link href={`/relationships/${relationship.supersedes.id}`} className="text-[var(--color-primary)] hover:underline">
            an earlier relationship
          </Link>{" "}
          ({formatDate(relationship.supersedes.effectiveFrom)} – {formatDate(relationship.supersedes.effectiveTo)}).
        </div>
      )}
      {relationship.supersededBy && (
        <div className="rounded-[var(--radius-control)] bg-slate-100 px-4 py-3 text-sm text-[var(--color-muted)]">
          Superseded by{" "}
          <Link href={`/relationships/${relationship.supersededBy.id}`} className="text-[var(--color-primary)] hover:underline">
            a newer relationship
          </Link>
          .
        </div>
      )}

      {relationship.notes && (
        <Card>
          <p className="text-sm text-[var(--color-muted)]">{relationship.notes}</p>
        </Card>
      )}

      <Card>
        <CardHeader title="Verification" />
        <RelationshipActions relationshipId={relationship.id} status={relationship.status} canEdit={canEdit} canVerify={canVerify} canSupersede={canSupersede} />
        {relationship.verifiedBy && (
          <p className="mt-3 text-xs text-[var(--color-muted)]">
            {relationship.status === "REJECTED" ? "Rejected" : "Verified"} by {relationship.verifiedBy}
            {relationship.verifiedAt ? ` on ${formatDate(relationship.verifiedAt)}` : ""}.
          </p>
        )}
      </Card>

      <Card>
        <CardHeader title="Evidence" action={canEdit ? <AddEvidenceForm relationshipId={relationship.id} /> : undefined} />
        <EvidenceList items={relationship.evidence} canVerify={canVerify} />
      </Card>
    </div>
  );
}
