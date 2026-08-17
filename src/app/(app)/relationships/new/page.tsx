"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ClientApiError } from "@/lib/apiClient";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EntityPicker } from "@/components/entities/EntityPicker";
import { RELATIONSHIP_TYPE_RULES, RELATIONSHIP_TYPES, type RelationshipType } from "@/lib/enums";
import { RELATIONSHIP_TYPE_LABEL_ID, ENTITY_TYPE_LABEL_ID } from "@/lib/id";

interface EntityOption {
  id: string;
  displayName: string;
  entityType: string;
}

export default function NewRelationshipPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [source, setSource] = useState<EntityOption | null>(null);
  const [target, setTarget] = useState<EntityOption | null>(null);
  const [relationshipType, setRelationshipType] = useState<RelationshipType>((searchParams.get("relationshipType") as RelationshipType) ?? "SHAREHOLDER_OF");
  const [ownershipPercentage, setOwnershipPercentage] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [effectiveTo, setEffectiveTo] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rules = RELATIONSHIP_TYPE_RULES[relationshipType];
  const sourceTypeLabels = rules.sourceTypes.map((t) => ENTITY_TYPE_LABEL_ID[t]).join(", ");
  const targetTypeLabels = rules.targetTypes.map((t) => ENTITY_TYPE_LABEL_ID[t]).join(", ");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!source || !target) {
      setError("Pilih entitas asal dan tujuan.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const relationship = await api.post<{ id: string }>("/api/relationships", {
        sourceEntityId: source.id,
        targetEntityId: target.id,
        relationshipType,
        ownershipPercentage: ownershipPercentage ? parseFloat(ownershipPercentage) : undefined,
        effectiveFrom,
        effectiveTo: effectiveTo || undefined,
        notes: notes || undefined,
      });
      showToast("Hubungan berhasil dibuat (Belum Diverifikasi). Tambahkan bukti, lalu ajukan untuk verifikasi.");
      router.push(`/relationships/${relationship.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Hubungan tidak dapat dibuat.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">Hubungan Baru</h1>
      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Jenis Hubungan
            <select className="input" value={relationshipType} onChange={(e) => setRelationshipType(e.target.value as RelationshipType)}>
              {RELATIONSHIP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {RELATIONSHIP_TYPE_LABEL_ID[t]}
                </option>
              ))}
            </select>
          </label>

          <EntityPicker label={`Entitas Asal (${sourceTypeLabels})`} value={source} onChange={setSource} />
          <EntityPicker label={`Entitas Tujuan (${targetTypeLabels})`} value={target} onChange={setTarget} />

          {rules.ownershipPercentageAllowed && (
            <label className="flex flex-col gap-1 text-sm">
              Persentase Kepemilikan {rules.ownershipPercentageRequired ? "*" : "(opsional)"}
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={ownershipPercentage}
                onChange={(e) => setOwnershipPercentage(e.target.value)}
                required={rules.ownershipPercentageRequired}
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Berlaku Efektif Mulai *
              <input className="input" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} required />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Berlaku Sampai
              <input className="input" type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            Catatan
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>

          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Hubungan"}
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
