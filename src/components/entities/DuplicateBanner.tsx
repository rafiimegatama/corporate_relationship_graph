"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ClientApiError } from "@/lib/apiClient";

interface Suggestion {
  entity: { id: string; displayName: string; entityType: string };
  similarity: number;
}

// Section 22: suggestion only, never auto-merged. "Keep Separate" just
// dismisses the banner for this view — it does not write anything, so the
// suggestion will resurface on a future visit if the names still match.
export function DuplicateBanner({ entityId, suggestions, canMerge }: { entityId: string; suggestions: Suggestion[]; canMerge: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  const [merging, setMerging] = useState<string | null>(null);
  const router = useRouter();
  const { showToast } = useToast();

  if (dismissed || suggestions.length === 0) return null;

  async function handleMerge(survivingEntityId: string) {
    const reason = window.prompt("Alasan menggabungkan entitas ini ke entitas terpilih:");
    if (!reason) return;
    setMerging(survivingEntityId);
    try {
      await api.post(`/api/entities/${entityId}/merge`, { survivingEntityId, reason });
      showToast("Entitas berhasil digabungkan.");
      router.push(`/entities/${survivingEntityId}`);
      router.refresh();
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Penggabungan gagal.", "error");
    } finally {
      setMerging(null);
    }
  }

  return (
    <div className="rounded-[var(--radius-control)] border border-[var(--color-warning)] bg-[var(--color-warning-bg)] p-4">
      <p className="mb-2 text-sm font-medium text-[var(--color-warning)]">Kemungkinan entitas duplikat ditemukan</p>
      <ul className="flex flex-col gap-2">
        {suggestions.map((s) => (
          <li key={s.entity.id} className="flex items-center justify-between text-sm">
            <Link href={`/entities/${s.entity.id}`} className="text-[var(--color-primary)] hover:underline">
              {s.entity.displayName} (kemiripan {(s.similarity * 100).toFixed(0)}%)
            </Link>
            {canMerge && (
              <Button variant="secondary" className="px-2 py-1 text-xs" disabled={merging === s.entity.id} onClick={() => handleMerge(s.entity.id)}>
                Gabungkan ke ini
              </Button>
            )}
          </li>
        ))}
      </ul>
      <button onClick={() => setDismissed(true)} className="mt-2 text-xs text-[var(--color-muted)] hover:underline">
        Pisahkan / abaikan
      </button>
    </div>
  );
}
