"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EntityPicker } from "@/components/entities/EntityPicker";
import { api, ClientApiError } from "@/lib/apiClient";
import { RELATIONSHIP_TYPE_LABEL_ID } from "@/lib/id";

interface EntityOption {
  id: string;
  displayName: string;
  entityType: string;
}

interface PathStep {
  relationship: {
    id: string;
    relationshipType: string;
    status: string;
    ownershipPercentage: number | null;
    source: EntityOption;
    target: EntityOption;
  };
  direction: "forward" | "backward";
}

// Section 17: "How is Jane Doe connected to PT ABC?" — generic connectivity
// across any relationship type, distinct from the ownership-percentage-only
// chains shown on the Ownership page.
export default function RelationshipSearchPage() {
  const [source, setSource] = useState<EntityOption | null>(null);
  const [target, setTarget] = useState<EntityOption | null>(null);
  const [result, setResult] = useState<{ path: PathStep[] } | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch() {
    if (!source || !target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ path: PathStep[] } | null>(`/api/graph/path?source=${source.id}&target=${target.id}`);
      setResult(res);
      setSearched(true);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Pencarian gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold text-[var(--color-text)]">Cari Koneksi</h1>
      <p className="mb-6 text-sm text-[var(--color-muted)]">Temukan bagaimana dua entitas terhubung, melalui jenis hubungan apa pun.</p>

      <Card className="mb-6">
        <div className="flex flex-col gap-4">
          <EntityPicker label="Dari" value={source} onChange={setSource} />
          <EntityPicker label="Ke" value={target} onChange={setTarget} />
          {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
          <Button onClick={handleSearch} disabled={!source || !target || loading} className="self-start">
            {loading ? "Mencari..." : "Cari Koneksi"}
          </Button>
        </div>
      </Card>

      {searched && (
        <Card>
          <CardHeader title="Hasil" />
          {!result || result.path.length === 0 ? (
            source && target && source.id === target.id ? (
              <p className="text-sm text-[var(--color-muted)]">Entitas yang dipilih sama.</p>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">
                Tidak ditemukan koneksi dalam batas kedalaman pencarian. Kedua entitas mungkin tidak terhubung, atau koneksinya
                berada di luar batas penelusuran.
              </p>
            )
          ) : (
            <ol className="flex flex-col gap-2 border-l-2 border-[var(--color-border)] pl-4">
              <li className="text-sm font-medium">{source?.displayName}</li>
              {result.path.map((step) => (
                <li key={step.relationship.id} className="text-sm">
                  <span className="text-[var(--color-muted)]">
                    {step.direction === "forward" ? "→" : "←"} {RELATIONSHIP_TYPE_LABEL_ID[step.relationship.relationshipType as keyof typeof RELATIONSHIP_TYPE_LABEL_ID] ?? step.relationship.relationshipType}
                    {step.relationship.ownershipPercentage !== null ? ` (${step.relationship.ownershipPercentage}%)` : ""}{" "}
                    <Badge status={step.relationship.status} />
                  </span>
                  <br />
                  <Link href={`/entities/${step.direction === "forward" ? step.relationship.target.id : step.relationship.source.id}`} className="font-medium text-[var(--color-primary)] hover:underline">
                    {step.direction === "forward" ? step.relationship.target.displayName : step.relationship.source.displayName}
                  </Link>{" "}
                  <Link href={`/relationships/${step.relationship.id}`} className="text-xs text-[var(--color-muted)] hover:underline">
                    (lihat hubungan)
                  </Link>
                </li>
              ))}
              <li className="text-sm text-[var(--color-muted)]">Panjang jalur: {result.path.length}</li>
            </ol>
          )}
        </Card>
      )}
    </div>
  );
}
