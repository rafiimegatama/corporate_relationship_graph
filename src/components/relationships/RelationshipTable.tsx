import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { RELATIONSHIP_TYPE_LABEL_ID } from "@/lib/id";

interface EntityRef {
  id: string;
  displayName: string;
  entityType: string;
}

interface RelationshipRow {
  id: string;
  relationshipType: string;
  status: string;
  ownershipPercentage: unknown;
  effectiveFrom: string | Date;
  effectiveTo: string | Date | null;
  source: EntityRef;
  target: EntityRef;
}

function formatDate(d: string | Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

// The one relationship-row rendering used by entity detail, the
// relationships list, and verification queue — a relationship always reads
// the same way everywhere (Section 26: direction/verification must be
// unambiguous and consistent).
export function RelationshipTable({ relationships, emptyMessage = "Tidak ada hubungan ditemukan." }: { relationships: RelationshipRow[]; emptyMessage?: string }) {
  if (relationships.length === 0) {
    return <p className="px-4 py-10 text-center text-sm text-[var(--color-muted)]">{emptyMessage}</p>;
  }

  return (
    <table className="w-full text-sm">
      <thead className="border-b border-[var(--color-border)] text-left text-xs uppercase text-[var(--color-muted)]">
        <tr>
          <th className="px-4 py-3">Dari</th>
          <th className="px-4 py-3">Hubungan</th>
          <th className="px-4 py-3">Ke</th>
          <th className="px-4 py-3">Kepemilikan</th>
          <th className="px-4 py-3">Berlaku</th>
          <th className="px-4 py-3">Status</th>
        </tr>
      </thead>
      <tbody>
        {relationships.map((r) => (
          <tr key={r.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-slate-50">
            <td className="px-4 py-3">
              <Link href={`/entities/${r.source.id}`} className="text-[var(--color-primary)] hover:underline">
                {r.source.displayName}
              </Link>
            </td>
            <td className="px-4 py-3">
              <Link href={`/relationships/${r.id}`} className="font-medium hover:underline">
                {RELATIONSHIP_TYPE_LABEL_ID[r.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABEL_ID] ?? r.relationshipType}
              </Link>
            </td>
            <td className="px-4 py-3">
              <Link href={`/entities/${r.target.id}`} className="text-[var(--color-primary)] hover:underline">
                {r.target.displayName}
              </Link>
            </td>
            <td className="px-4 py-3 text-[var(--color-muted)]">
              {r.ownershipPercentage !== null && r.ownershipPercentage !== undefined ? `${r.ownershipPercentage}%` : "—"}
            </td>
            <td className="px-4 py-3 text-[var(--color-muted)]">
              {formatDate(r.effectiveFrom)} – {formatDate(r.effectiveTo)}
            </td>
            <td className="px-4 py-3">
              <Badge status={r.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
