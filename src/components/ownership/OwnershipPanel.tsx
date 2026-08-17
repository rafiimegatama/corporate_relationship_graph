import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";

interface EntityRef {
  id: string;
  displayName: string;
  entityType: string;
}

interface DirectOwner {
  relationshipId: string;
  sourceEntity: EntityRef;
  percentage: number;
  status: string;
  evidenceVerifiedCount: number;
}

interface PathStep {
  relationshipId: string;
  sourceEntity: EntityRef;
  targetEntity: EntityRef;
  percentage: number;
  status: string;
  evidenceVerifiedCount: number;
}

interface OwnershipPath {
  steps: PathStep[];
  cumulativePercentage: number;
}

interface OwnershipSummary {
  rootEntity: EntityRef;
  totalPercentage: number;
  paths: OwnershipPath[];
  dataQualityWarning: string | null;
}

// Every percentage shown here traces back to the relationships that
// produced it — never a bare number (Section 18/11). "Calculated" labeling
// is never swapped for "confirmed"/"verified" language (P0 Step 6 rule 3:
// clearly distinguish stored fact / calculated value / verification status).
export function OwnershipPanel({
  directOwners,
  indirectSummaries,
  truncated,
}: {
  directOwners: DirectOwner[];
  indirectSummaries: OwnershipSummary[];
  truncated: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Pemegang Saham Langsung" />
        {directOwners.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">Tidak ditemukan hubungan Pemegang Saham langsung per tanggal ini.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {directOwners.map((d) => (
              <li key={d.relationshipId} className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] px-3 py-2 text-sm">
                <Link href={`/entities/${d.sourceEntity.id}`} className="text-[var(--color-primary)] hover:underline">
                  {d.sourceEntity.displayName}
                </Link>
                <span className="flex items-center gap-2">
                  <span className="font-medium">{d.percentage}%</span>
                  <Badge status={d.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Kepemilikan Tidak Langsung (Dihitung)" />
        {truncated && (
          <p className="mb-3 rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-3 py-2 text-xs text-[var(--color-warning)]">
            Penelusuran mencapai batas kedalaman/jumlah entitas — hasil mungkin tidak lengkap untuk struktur yang sangat dalam.
          </p>
        )}
        {indirectSummaries.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">Tidak ditemukan jalur kepemilikan tidak langsung.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {indirectSummaries.map((summary) => (
              <li key={summary.rootEntity.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <Link href={`/entities/${summary.rootEntity.id}`} className="font-medium text-[var(--color-primary)] hover:underline">
                    {summary.rootEntity.displayName}
                  </Link>
                  <span className="text-sm font-semibold">{summary.totalPercentage.toFixed(2)}%</span>
                </div>
                {summary.dataQualityWarning && (
                  <p className="mb-2 rounded-[var(--radius-control)] bg-[var(--color-warning-bg)] px-3 py-1.5 text-xs text-[var(--color-warning)]">
                    {summary.dataQualityWarning}
                  </p>
                )}
                <p className="mb-2 text-xs text-[var(--color-muted)]">
                  Kepemilikan tidak langsung dihitung melalui {summary.paths.length} jalur — bukan penetapan pemilik manfaat
                  (beneficial owner) yang terkonfirmasi, kecuali telah diverifikasi secara terpisah.
                </p>
                {summary.paths.map((path, idx) => (
                  <details key={idx} className="mb-1 rounded-[var(--radius-control)] bg-slate-50 px-3 py-2 text-sm">
                    <summary className="cursor-pointer select-none">
                      Jalur {idx + 1}: {path.cumulativePercentage.toFixed(2)}%
                    </summary>
                    <ol className="mt-2 flex flex-col gap-1 border-l-2 border-[var(--color-border)] pl-3">
                      {path.steps.map((step) => (
                        <li key={step.relationshipId} className="text-xs text-[var(--color-muted)]">
                          <Link href={`/entities/${step.sourceEntity.id}`} className="text-[var(--color-primary)] hover:underline">
                            {step.sourceEntity.displayName}
                          </Link>{" "}
                          → {step.percentage}% →{" "}
                          <Link href={`/entities/${step.targetEntity.id}`} className="text-[var(--color-primary)] hover:underline">
                            {step.targetEntity.displayName}
                          </Link>{" "}
                          <Badge status={step.status} /> · {step.evidenceVerifiedCount} bukti terverifikasi ·{" "}
                          <Link href={`/relationships/${step.relationshipId}`} className="hover:underline">
                            lihat
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </details>
                ))}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
