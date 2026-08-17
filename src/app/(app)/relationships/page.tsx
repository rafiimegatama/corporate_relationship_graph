import Link from "next/link";
import { findRelationships } from "@/lib/services/relationship";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { RelationshipTable } from "@/components/relationships/RelationshipTable";
import { RelationshipFilterBar } from "@/components/relationships/RelationshipFilterBar";
import type { RelationshipStatus, RelationshipType } from "@/lib/enums";

export const dynamic = "force-dynamic";

export default async function RelationshipsPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ relationshipType?: string; status?: string; includeHistory?: string }>;
}) {
  const searchParams = await searchParamsPromise;
  const result = await findRelationships({
    relationshipType: searchParams.relationshipType as RelationshipType | undefined,
    status: searchParams.status as RelationshipStatus | undefined,
    includeHistory: searchParams.includeHistory === "true",
    limit: 200,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[var(--color-text)]">Relationships</h1>
          <p className="text-sm text-[var(--color-muted)]">{result.total} relationships as of {new Date(result.asOfDate).toLocaleDateString("en-GB")}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/relationships/search">
            <Button variant="secondary">Connection Search</Button>
          </Link>
          <Link href="/relationships/new">
            <Button>New Relationship</Button>
          </Link>
        </div>
      </div>

      <RelationshipFilterBar />

      <Card className="overflow-x-auto p-0">
        <RelationshipTable relationships={result.items} />
      </Card>
    </div>
  );
}
