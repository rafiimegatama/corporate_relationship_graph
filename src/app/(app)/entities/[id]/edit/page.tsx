"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ClientApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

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
      showToast("Entity updated.");
      router.push(`/entities/${params.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Failed to update entity.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!form) return <p className="text-sm text-[var(--color-muted)]">Loading...</p>;

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">Edit Entity</h1>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Display name *
            <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Legal name
            <input className="input" value={form.legalName ?? ""} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Identity number
            <input className="input" value={form.identityNumber ?? ""} onChange={(e) => setForm({ ...form, identityNumber: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Status
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} disabled={form.status === "MERGED"}>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Notes
            <textarea className="input" rows={3} value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
