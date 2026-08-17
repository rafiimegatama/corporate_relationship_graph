"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ClientApiError } from "@/lib/apiClient";

// The verification action set (Section 20) — one implementation, used from
// the relationship detail page and the verification queue alike.
export function RelationshipActions({
  relationshipId,
  status,
  canEdit,
  canVerify,
  canSupersede,
}: {
  relationshipId: string;
  status: string;
  canEdit: boolean;
  canVerify: boolean;
  canSupersede: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [supersedeOpen, setSupersedeOpen] = useState(false);
  const [newPercentage, setNewPercentage] = useState("");
  const [newEffectiveFrom, setNewEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [newNotes, setNewNotes] = useState("");

  async function run(action: () => Promise<unknown>, successMessage: string) {
    setBusy(true);
    try {
      await action();
      showToast(successMessage);
      router.refresh();
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Aksi gagal dijalankan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleSupersede(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api.post<{ new: { id: string } }>(`/api/relationships/${relationshipId}/supersede`, {
        ownershipPercentage: newPercentage ? parseFloat(newPercentage) : undefined,
        effectiveFrom: newEffectiveFrom,
        notes: newNotes || undefined,
      });
      showToast("Perubahan hubungan berhasil dicatat.");
      router.push(`/relationships/${result.new.id}`);
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Gagal mencatat perubahan.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {canVerify && status === "UNVERIFIED" && (
          <Button variant="secondary" disabled={busy} onClick={() => run(() => api.post(`/api/relationships/${relationshipId}/review`), "Ditandai sedang ditinjau.")}>
            Mulai Tinjauan
          </Button>
        )}
        {canVerify && (status === "UNVERIFIED" || status === "UNDER_REVIEW") && (
          <Button disabled={busy} onClick={() => run(() => api.post(`/api/relationships/${relationshipId}/verify`), "Hubungan berhasil diverifikasi.")}>
            Verifikasi
          </Button>
        )}
        {canVerify && (status === "UNVERIFIED" || status === "UNDER_REVIEW") && (
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => {
              const reason = window.prompt("Alasan menolak hubungan ini:");
              if (reason) run(() => api.post(`/api/relationships/${relationshipId}/reject`, { reason }), "Hubungan ditolak.");
            }}
          >
            Tolak
          </Button>
        )}
        {canSupersede && status === "VERIFIED" && (
          <Button variant="secondary" disabled={busy} onClick={() => setSupersedeOpen((v) => !v)}>
            Catat Perubahan
          </Button>
        )}
      </div>

      {supersedeOpen && (
        <form onSubmit={handleSupersede} className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
          <p className="text-sm text-[var(--color-muted)]">
            Tindakan ini menutup hubungan TERVERIFIKASI saat ini pada tanggal efektif baru, lalu membuat hubungan baru berstatus BELUM DIVERIFIKASI
            yang harus diverifikasi ulang secara terpisah.
          </p>
          <label className="flex flex-col gap-1 text-sm">
            Persentase baru (kosongkan untuk tetap sama)
            <input className="input" type="number" min={0} max={100} step={0.01} value={newPercentage} onChange={(e) => setNewPercentage(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Berlaku efektif mulai *
            <input className="input" type="date" value={newEffectiveFrom} onChange={(e) => setNewEffectiveFrom(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Catatan
            <textarea className="input" rows={2} value={newNotes} onChange={(e) => setNewNotes(e.target.value)} />
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              Konfirmasi Perubahan
            </Button>
            <Button type="button" variant="secondary" onClick={() => setSupersedeOpen(false)}>
              Batal
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
