import { getDashboardSummary } from "@/lib/services/dashboard";
import { StatCard } from "@/components/StatCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Dashboard</h1>
        <p className="text-sm text-[var(--color-muted)]">Operational overview — every number links to its underlying records.</p>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Entities</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Entities" value={summary.totalEntities} href="/entities" />
          <StatCard label="Companies" value={summary.companies} href="/entities?entityType=COMPANY" />
          <StatCard label="People" value={summary.people} href="/entities?entityType=PERSON" />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Relationships</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Active Relationships" value={summary.activeRelationships} href="/relationships?status=VERIFIED" />
          <StatCard label="Unverified" value={summary.unverifiedRelationships} href="/verification?status=UNVERIFIED" tone="warning" />
          <StatCard label="Under Review" value={summary.underReviewRelationships} href="/verification?status=UNDER_REVIEW" tone="warning" />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Needs attention</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Evidence Pending Verification" value={summary.evidencePendingVerification} href="/evidence?status=UNVERIFIED" tone="warning" />
          <StatCard label="Recently Changed Structures (14d)" value={summary.recentlyChangedStructures} href="/audit-log?entityType=RELATIONSHIP" />
        </div>
      </div>
    </div>
  );
}
