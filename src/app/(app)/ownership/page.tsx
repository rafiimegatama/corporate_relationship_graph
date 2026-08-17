"use client";

import { useState } from "react";
import { EntityPicker } from "@/components/entities/EntityPicker";
import { OwnershipPanel } from "@/components/ownership/OwnershipPanel";
import { Card } from "@/components/ui/Card";
import { api } from "@/lib/apiClient";

interface EntityOption {
  id: string;
  displayName: string;
  entityType: string;
}

interface OwnershipResponse {
  directOwners: any[];
  calculatedIndirectOwnership: any[];
  indirectTraversalTruncated: boolean;
}

// Section 18 — dedicated ownership analysis, entity-first: pick the entity
// whose ownership structure you want to inspect, then reuse the same
// OwnershipPanel the entity detail page's Ownership tab uses (one
// canonical ownership rendering, not two).
export default function OwnershipPage() {
  const [entity, setEntity] = useState<EntityOption | null>(null);
  const [data, setData] = useState<OwnershipResponse | null>(null);
  const [asOfDate, setAsOfDate] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(selected: EntityOption, date: string) {
    setLoading(true);
    try {
      const qs = date ? `?asOfDate=${date}` : "";
      const res = await api.get<OwnershipResponse>(`/api/entities/${selected.id}/ownership${qs}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Kepemilikan</h1>
        <p className="text-sm text-[var(--color-muted)]">Pilih entitas untuk melihat kepemilikan langsung dan kepemilikan tidak langsung yang dihitung.</p>
      </div>

      <Card className="max-w-xl">
        <div className="flex flex-col gap-4">
          <EntityPicker
            label="Entitas"
            value={entity}
            onChange={(e) => {
              setEntity(e);
              setData(null);
              if (e) load(e, asOfDate);
            }}
          />
          <label className="flex flex-col gap-1 text-sm">
            Per Tanggal
            <input
              className="input max-w-[200px]"
              type="date"
              value={asOfDate}
              onChange={(e) => {
                setAsOfDate(e.target.value);
                if (entity) load(entity, e.target.value);
              }}
            />
          </label>
        </div>
      </Card>

      {loading && <p className="text-sm text-[var(--color-muted)]">Memuat data...</p>}

      {data && (
        <OwnershipPanel
          directOwners={data.directOwners}
          indirectSummaries={data.calculatedIndirectOwnership}
          truncated={data.indirectTraversalTruncated}
        />
      )}
    </div>
  );
}
