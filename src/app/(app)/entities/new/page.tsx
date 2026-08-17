"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ClientApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ENTITY_TYPES } from "@/lib/enums";

export default function NewEntityPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    entityType: "PERSON",
    displayName: "",
    legalName: "",
    identityNumber: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const entity = await api.post<{ id: string }>("/api/entities", form);
      showToast("Entity created.");
      router.push(`/entities/${entity.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Failed to create entity.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">New Entity</h1>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Entity type
            <select className="input" value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value })}>
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Display name *
            <input
              className="input"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Legal name
            <input className="input" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Identity number (KTP/NPWP/registration no.)
            <input className="input" value={form.identityNumber} onChange={(e) => setForm({ ...form, identityNumber: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Notes
            <textarea className="input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Entity"}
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
