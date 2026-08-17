import { findRelationships } from "@/lib/services/relationship";
import { Card } from "@/components/ui/Card";
import { RelationshipTable } from "@/components/relationships/RelationshipTable";
import { UI_TEXT_ID } from "@/lib/id";
import type { RelationshipStatus } from "@/lib/enums";

export const dynamic = "force-dynamic";

// The Section 20 verification queue: everything not yet in a terminal
// state (VERIFIED/REJECTED/SUPERSEDED). Reuses findRelationships/
// RelationshipTable — clicking a row opens the full detail page where the
// actual verify/reject/review actions live (RelationshipActions), so this
// queue never reimplements the state machine.
export default async function VerificationPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ status?: string }> }) {
  const searchParams = await searchParamsPromise;
  const requestedStatus = searchParams.status as RelationshipStatus | undefined;

  const results =
    requestedStatus === "UNVERIFIED" || requestedStatus === "UNDER_REVIEW"
      ? [await findRelationships({ status: requestedStatus, includeHistory: true, limit: 200 })]
      : await Promise.all([
          findRelationships({ status: "UNVERIFIED", includeHistory: true, limit: 200 }),
          findRelationships({ status: "UNDER_REVIEW", includeHistory: true, limit: 200 }),
        ]);

  const items = results.flatMap((r) => r.items).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Antrean Verifikasi</h1>
        <p className="text-sm text-[var(--color-muted)]">{items.length} hubungan menunggu keputusan verifikasi</p>
      </div>

      <Card className="overflow-x-auto p-0">
        <RelationshipTable relationships={items} emptyMessage={UI_TEXT_ID.verification.empty} />
      </Card>
    </div>
  );
}
