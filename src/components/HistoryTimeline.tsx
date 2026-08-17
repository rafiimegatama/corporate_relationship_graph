import { Card, CardHeader } from "@/components/ui/Card";
import { AUDIT_ACTION_LABEL_ID } from "@/lib/id";
import type { AuditAction } from "@/lib/enums";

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
  return new Date(d).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Reads the same audit_log rows the Audit Trail page shows, scoped to one
// entity — a single source of history, not a second timeline concept.
export function HistoryTimeline({ entries }: { entries: AuditEntry[] }) {
  return (
    <Card>
      <CardHeader title="Riwayat Aktivitas" />
      {entries.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)]">Belum ada perubahan yang tercatat.</p>
      ) : (
        <ol className="flex flex-col gap-3 border-l-2 border-[var(--color-border)] pl-4">
          {entries.map((entry) => (
            <li key={entry.id} className="text-sm">
              <p className="font-medium text-[var(--color-text)]">{AUDIT_ACTION_LABEL_ID[entry.action as AuditAction] ?? entry.action.replace(/_/g, " ")}</p>
              <p className="text-xs text-[var(--color-muted)]">
                {formatDateTime(entry.occurredAt)} · oleh {entry.userId}
              </p>
              {entry.reason && <p className="mt-0.5 text-xs text-[var(--color-muted)]">{entry.reason}</p>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
