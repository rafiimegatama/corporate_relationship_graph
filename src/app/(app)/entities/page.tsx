import Link from "next/link";
import { searchEntities } from "@/lib/services/entity";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EntityFilterBar } from "@/components/entities/EntityFilterBar";
import { ENTITY_TYPE_LABEL_ID, UI_TEXT_ID } from "@/lib/id";
import type { EntityStatus, EntityType } from "@/lib/enums";

export const dynamic = "force-dynamic";

// Primary search entry point (P0 Step 4) — staff reach this before ever
// opening the graph.
export default async function EntitiesPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ search?: string; entityType?: string; status?: string }>;
}) {
  const searchParams = await searchParamsPromise;
  const result = await searchEntities({
    search: searchParams.search,
    entityType: searchParams.entityType as EntityType | undefined,
    status: searchParams.status as EntityStatus | undefined,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--color-text)]">{UI_TEXT_ID.search.title}</h1>
          <p className="text-sm text-[var(--color-muted)]">{result.total} entitas</p>
        </div>
        <Link href="/entities/new">
          <Button>Entitas Baru</Button>
        </Link>
      </div>

      <EntityFilterBar />

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--color-border)] text-left text-xs uppercase text-[var(--color-muted)]">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Jenis</th>
              <th className="px-4 py-3">Identifier</th>
              <th className="px-4 py-3">Hubungan</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((entity) => (
              <tr key={entity.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/entities/${entity.id}`} className="font-medium text-[var(--color-primary)] hover:underline">
                    {entity.displayName}
                  </Link>
                  {entity.legalName && <p className="text-xs text-[var(--color-muted)]">{entity.legalName}</p>}
                </td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{ENTITY_TYPE_LABEL_ID[entity.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? entity.entityType}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{entity.identityNumber ?? "Belum tersedia"}</td>
                <td className="px-4 py-3 text-[var(--color-muted)]">{entity.relationshipCount}</td>
                <td className="px-4 py-3">
                  <Badge status={entity.status} />
                </td>
              </tr>
            ))}
            {result.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--color-muted)]">
                  <p className="font-medium text-[var(--color-text)]">{UI_TEXT_ID.search.noResults}</p>
                  <p className="mt-1">{UI_TEXT_ID.search.noResultsHint}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
