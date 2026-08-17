import { requireSession } from "@/lib/requireSession";
import { GraphExplorer } from "@/components/graph/GraphExplorer";

export const dynamic = "force-dynamic";

export default async function GraphPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ focus?: string }> }) {
  const searchParams = await searchParamsPromise;
  const session = await requireSession();
  return (
    <div>
      <h1 className="mb-3 text-xl font-semibold text-[var(--color-text)]">Graph Explorer</h1>
      <GraphExplorer initialFocusId={searchParams.focus} role={session.role} />
    </div>
  );
}
