"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api, ClientApiError } from "@/lib/apiClient";

// References an external document system by id/URL rather than uploading a
// file — this app does not build a second document repository
// (CLAUDE.md §2).
export function AddEvidenceForm({ relationshipId }: { relationshipId: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    documentReference: "",
    documentType: "",
    documentNumber: "",
    documentDate: "",
    pageNumber: "",
    externalSystem: "",
    externalDocumentId: "",
    externalUrl: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/api/relationships/${relationshipId}/evidence`, {
        ...form,
        documentDate: form.documentDate || undefined,
        pageNumber: form.pageNumber ? parseInt(form.pageNumber, 10) : undefined,
      });
      showToast("Evidence added.");
      setOpen(false);
      router.refresh();
    } catch (err) {
      showToast(err instanceof ClientApiError ? err.message : "Failed to add evidence.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Add Evidence
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Document reference (e.g. Akta No.)
          <input className="input" value={form.documentReference} onChange={(e) => setForm({ ...form, documentReference: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Document type
          <input className="input" value={form.documentType} onChange={(e) => setForm({ ...form, documentType: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Document number
          <input className="input" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Document date
          <input className="input" type="date" value={form.documentDate} onChange={(e) => setForm({ ...form, documentDate: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Page number
          <input className="input" type="number" value={form.pageNumber} onChange={(e) => setForm({ ...form, pageNumber: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          External system
          <input className="input" placeholder="e.g. notarist-rag" value={form.externalSystem} onChange={(e) => setForm({ ...form, externalSystem: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          External document ID
          <input className="input" value={form.externalDocumentId} onChange={(e) => setForm({ ...form, externalDocumentId: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          External URL
          <input className="input" value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Notes
        <textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Adding..." : "Add Evidence"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
