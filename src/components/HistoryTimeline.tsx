import { Card, CardHeader } from "@/components/ui/Card";

interface AuditEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  userId: string;
  occurredAt: string | Date;
  reason: string | null;
}

function formatDateTime(d: string | Date): string {
  return new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Reads the same audit_log rows the Audit Trail page shows, scoped to one
// entity — a single source of history, not a second timeline concept.
export function HistoryTimeline({ entries }: { entries: AuditEntry[] }) {
  return (
    <Card>
      <CardHeader title="History" />
      {entries.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">No recorded changes yet.</p>
      ) : (
        <ol className="flex flex-col gap-3 border-l-2 border-[var(--color-border)] pl-4">
          {entries.map((entry) => (
            <li key={entry.id} className="text-sm">
              <p className="font-medium text-[var(--color-text)]">{entry.action.replace(/_/g, " ")}</p>
              <p className="text-xs text-[var(--color-muted)]">
                {formatDateTime(entry.occurredAt)} · by {entry.userId}
              </p>
              {entry.reason && <p className="mt-0.5 text-xs text-[var(--color-muted)]">{entry.reason}</p>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
