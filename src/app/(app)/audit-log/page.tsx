import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/Card";
import { AuditEntityTypeFilter } from "@/components/audit/AuditEntityTypeFilter";
import { AUDIT_ENTITY_TYPES, type AuditEntityType } from "@/lib/enums";

export const dynamic = "force-dynamic";

function formatDateTime(d: Date): string {
  return new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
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
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Audit Trail</h1>
        <p className="text-sm text-[var(--color-muted)]">Every material mutation — entity, relationship, evidence, and staff changes. Append-only.</p>
      </div>

      <AuditEntityTypeFilter />

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] text-left text-xs uppercase text-[var(--color-muted)]">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity Type</th>
              <th className="px-4 py-3">Entity ID</th>
              <th className="px-4 py-3">By</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-b border-[var(--color-border)] last:border-0">
                <td className="px-4 py-3 text-[var(--color-muted)]">{formatDateTime(e.occurredAt)}</td>
                <td className="px-4 py-3 font-medium">{e.action.replace(/_/g, " ")}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{e.entityType}</td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--color-muted)]">{e.entityId.slice(0, 8)}…</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{e.userId}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{e.reason ?? "—"}</td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[var(--color-muted)]">
                  No audit entries match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
