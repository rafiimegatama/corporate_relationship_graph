// Verification/status badges used everywhere a relationship, evidence, or
// entity status is shown — one canonical mapping so "VERIFIED" always
// looks the same color across graph, list, and detail views (Section 26:
// never hide verification status, never let it drift visually per screen).

const STATUS_STYLES: Record<string, string> = {
  VERIFIED: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
  ACTIVE: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
  UNVERIFIED: "bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
  UNDER_REVIEW: "bg-[var(--color-info-bg)] text-[var(--color-info)]",
  REJECTED: "bg-[var(--color-danger-bg)] text-[var(--color-danger)]",
  SUPERSEDED: "bg-slate-200 text-slate-600",
  INACTIVE: "bg-slate-200 text-slate-600",
  MERGED: "bg-slate-200 text-slate-600",
};

export function Badge({ status, label }: { status: string; label?: string }) {
  const style = STATUS_STYLES[status] ?? "bg-slate-200 text-slate-600";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}
