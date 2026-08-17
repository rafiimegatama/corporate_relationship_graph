import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/Card";
import { AuditEntityTypeFilter } from "@/components/audit/AuditEntityTypeFilter";
import { AUDIT_ENTITY_TYPES, type AuditEntityType, type AuditAction } from "@/lib/enums";
import { AUDIT_ENTITY_TYPE_LABEL_ID, AUDIT_ACTION_LABEL_ID } from "@/lib/id";

export const dynamic = "force-dynamic";

function formatDateTime(d: Date): string {
  return new Date(d).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function AuditLogPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ entityType?: string; entityId?: string }> }) {
  const searchParams = await searchParamsPromise;
  const entityType = searchParams.entityType && AUDIT_ENTITY_TYPES.includes(searchParams.entityType as AuditEntityType) ? (searchParams.entityType as AuditEntityType) : undefined;
  const entries = await prisma.auditLog.findMany({
    where: { entityType, entityId: searchParams.entityId },
    orderBy: { occurredAt: "desc" },
    take: 300,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Riwayat Aktivitas</h1>
        <p className="text-sm text-[var(--color-muted)]">Setiap perubahan penting — entitas, hubungan, bukti, dan staf. Tidak dapat diubah atau dihapus (append-only).</p>
      </div>

      <AuditEntityTypeFilter />

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] text-left text-xs uppercase text-[var(--color-muted)]">
            <tr>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Aksi</th>
              <th className="px-4 py-3">Jenis Entitas</th>
              <th className="px-4 py-3">ID Entitas</th>
              <th className="px-4 py-3">Oleh</th>
              <th className="px-4 py-3">Alasan</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-b border-[var(--color-border)] last:border-0">
                <td className="px-4 py-3 text-[var(--color-muted)]">{formatDateTime(e.occurredAt)}</td>
                <td className="px-4 py-3 font-medium">{AUDIT_ACTION_LABEL_ID[e.action as AuditAction] ?? e.action.replace(/_/g, " ")}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{AUDIT_ENTITY_TYPE_LABEL_ID[e.entityType as AuditEntityType] ?? e.entityType}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--color-muted)]">{e.entityId.slice(0, 8)}…</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{e.userId}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{e.reason ?? "—"}</td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--color-muted)]">
                  Tidak ada data riwayat yang sesuai dengan filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
