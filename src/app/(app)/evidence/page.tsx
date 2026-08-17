import { requireSession } from "@/lib/requireSession";
import { listAllEvidence } from "@/lib/services/evidence";
import { hasPermission } from "@/lib/permissions";
import { Card } from "@/components/ui/Card";
import { EvidenceStatusFilter } from "@/components/evidence/EvidenceStatusFilter";
import { EvidenceQueueClient } from "@/components/evidence/EvidenceQueueClient";
import { EVIDENCE_VERIFICATION_STATUSES } from "@/lib/enums";

export const dynamic = "force-dynamic";

export default async function EvidencePage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ status?: string }> }) {
  const searchParams = await searchParamsPromise;
  const session = await requireSession();
  const status = searchParams.status && EVIDENCE_VERIFICATION_STATUSES.includes(searchParams.status as any) ? searchParams.status : undefined;
  const result = await listAllEvidence({ verificationStatus: status });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Bukti Pendukung</h1>
        <p className="text-sm text-[var(--color-muted)]">{result.total} data bukti</p>
      </div>

      <EvidenceStatusFilter />

      <Card>
        <EvidenceQueueClient items={result.items as any} canVerify={hasPermission(session.role, "VERIFY")} />
      </Card>
    </div>
  );
}
