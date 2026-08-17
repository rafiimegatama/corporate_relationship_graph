"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ClientApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UI_TEXT_ID } from "@/lib/id";

interface EntityData {
  id: string;
  displayName: string;
  legalName: string | null;
  identityNumber: string | null;
  status: string;
  notes: string | null;
}

export default function EditEntityPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  // Client Components can't be async — React's use() unwraps the params
  // Promise Next 15+ passes instead.
  const params = use(paramsPromise);
  const router = useRouter();
  const { showToast } = useToast();
  const [form, setForm] = useState<EntityData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<EntityData>(`/api/entities/${params.id}`).then(setForm).catch(() => setForm(null));
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.patch(`/api/entities/${params.id}`, {
        displayName: form.displayName,
        legalName: form.legalName || null,
        identityNumber: form.identityNumber || null,
        status: form.status === "MERGED" ? undefined : form.status,
        notes: form.notes || null,
      });
      showToast("Entitas berhasil diperbarui.");
      router.push(`/entities/${params.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Entitas tidak dapat diperbarui.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!form) return <p className="text-sm text-[var(--color-muted)]">{UI_TEXT_ID.loading}</p>;

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">Ubah Entitas</h1>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Nama Tampilan *
            <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Nama Resmi/Legal
            <input className="input" value={form.legalName ?? ""} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Identifier
            <input className="input" value={form.identityNumber ?? ""} onChange={(e) => setForm({ ...form, identityNumber: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Status
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} disabled={form.status === "MERGED"}>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Tidak Aktif</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Catatan
            <textarea className="input" rows={3} value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Batal
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
