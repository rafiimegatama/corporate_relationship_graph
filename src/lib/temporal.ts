// The ONE canonical temporal predicate (CLAUDE.md §5.3). Graph, timeline,
// ownership calculation, and search all call this — never reimplement
// date-range logic elsewhere.
//
// Deliberately date-only: verification-status filtering (VERIFIED vs
// UNVERIFIED vs REJECTED/SUPERSEDED) is a separate, independent filter
// applied by callers — conflating the two would hide "not yet verified but
// dated as active" relationships instead of badging them, which the UX
// principles (Section 26: "don't hide verification status") explicitly
// warn against.

export interface TemporalRange {
  effectiveFrom: Date;
  effectiveTo: Date | null;
}

export function isRelationshipActiveAt(relationship: TemporalRange, asOfDate: Date): boolean {
  if (relationship.effectiveFrom > asOfDate) return false;
  if (relationship.effectiveTo && relationship.effectiveTo < asOfDate) return false;
  return true;
}

// REJECTED and SUPERSEDED rows are permanently historical regardless of
// date — they never appear in a "current" or "as of date" view, only in
// full history. This is the status-side counterpart callers combine with
// isRelationshipActiveAt().
export function isStatusCurrent(status: string): boolean {
  return status !== "REJECTED" && status !== "SUPERSEDED";
}
