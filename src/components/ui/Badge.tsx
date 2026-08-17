import { statusVisualId, type StatusVisual } from "@/lib/id";

// Verification/status badges used everywhere a relationship, evidence, or
// entity status is shown — one canonical mapping (src/lib/id.ts) so a
// given status always looks and reads the same across graph, list, and
// detail views. Icon + Indonesian label together, never color alone
// (P0 Step 10/15 — status must not be communicated by color alone).

const TONE_STYLES: Record<StatusVisual["tone"], string> = {
  success: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
  warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
  danger: "bg-[var(--color-danger-bg)] text-[var(--color-danger)]",
  info: "bg-[var(--color-info-bg)] text-[var(--color-info)]",
  muted: "bg-slate-200 text-slate-600",
};

const ICON_GLYPH: Record<StatusVisual["icon"], string> = {
  check: "✓",
  warning: "⚠",
  cross: "✕",
  dash: "—",
};

export function Badge({ status, label }: { status: string; label?: string }) {
  const visual = statusVisualId(status);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_STYLES[visual.tone]}`}
      role="status"
    >
      <span aria-hidden="true">{ICON_GLYPH[visual.icon]}</span>
      {label ?? visual.label}
    </span>
  );
}
