import { getDashboardSummary } from "@/lib/services/dashboard";
import { StatCard } from "@/components/StatCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const summary = await getDashboardSummary();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Dashboard</h1>
        <p className="text-sm text-[var(--color-muted)]">Ringkasan operasional — setiap angka terhubung ke data yang mendasarinya.</p>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Entitas</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Entitas" value={summary.totalEntities} href="/entities" />
          <StatCard label="Perusahaan" value={summary.companies} href="/entities?entityType=COMPANY" />
          <StatCard label="Individu" value={summary.people} href="/entities?entityType=PERSON" />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Hubungan</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Hubungan Aktif" value={summary.activeRelationships} href="/relationships?status=VERIFIED" />
          <StatCard label="Belum Diverifikasi" value={summary.unverifiedRelationships} href="/verification?status=UNVERIFIED" tone="warning" />
          <StatCard label="Sedang Ditinjau" value={summary.underReviewRelationships} href="/verification?status=UNDER_REVIEW" tone="warning" />
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Perlu Perhatian</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Bukti Menunggu Verifikasi" value={summary.evidencePendingVerification} href="/evidence?status=UNVERIFIED" tone="warning" />
          <StatCard label="Struktur Berubah Baru-baru Ini (14 hari)" value={summary.recentlyChangedStructures} href="/audit-log?entityType=RELATIONSHIP" />
        </div>
      </div>
    </div>
  );
}
