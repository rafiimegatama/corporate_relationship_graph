// In-memory PIN-attempt lockout, keyed by staffId (not source IP — the PIN
// is what's being brute-forced, and this stays correct regardless of which
// network path a request came through). In-memory is appropriate here: this
// app runs as a single Node process per CLAUDE.md §4 deployment model, not
// multiple horizontally-scaled instances.

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

interface AttemptRecord {
  failures: number;
  lockedUntil: number | null;
}

const attempts = new Map<string, AttemptRecord>();

export const loginAttemptTracker = {
  checkLockout(staffId: string): { locked: boolean; retryAfterMs: number } {
    const record = attempts.get(staffId);
    if (!record || !record.lockedUntil) return { locked: false, retryAfterMs: 0 };
    const remaining = record.lockedUntil - Date.now();
    if (remaining <= 0) {
      attempts.delete(staffId);
      return { locked: false, retryAfterMs: 0 };
    }
    return { locked: true, retryAfterMs: remaining };
  },

  recordFailure(staffId: string): void {
    const record = attempts.get(staffId) ?? { failures: 0, lockedUntil: null };
    record.failures += 1;
    if (record.failures >= MAX_ATTEMPTS) {
      record.lockedUntil = Date.now() + LOCKOUT_MS;
    }
    attempts.set(staffId, record);
  },

  recordSuccess(staffId: string): void {
    attempts.delete(staffId);
  },
};
