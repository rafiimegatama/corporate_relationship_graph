"use client";

import { useState } from "react";
import { RelationshipTable } from "@/components/relationships/RelationshipTable";
import { OwnershipPanel } from "@/components/ownership/OwnershipPanel";
import { EvidenceList, type EvidenceItem } from "@/components/evidence/EvidenceList";
import { HistoryTimeline } from "@/components/HistoryTimeline";
import { Card, CardHeader } from "@/components/ui/Card";
import { ENTITY_TYPE_LABEL_ID, ENTITY_STATUS_LABEL_ID } from "@/lib/id";

const TABS = ["Ringkasan", "Hubungan", "Kepemilikan", "Bukti Pendukung", "Riwayat Aktivitas"] as const;
type Tab = (typeof TABS)[number];

interface EntityInfo {
  id: string;
  displayName: string;
  legalName: string | null;
  entityType: string;
  status: string;
  identityNumber: string | null;
  externalSystem: string | null;
  externalUrl: string | null;
  externalEntityId: string | null;
  notes: string | null;
}

export function EntityDetailTabs({
  entity,
  relationships,
  directOwners,
  indirectSummaries,
  ownershipTruncated,
  evidence,
  historyEntries,
  canVerify,
}: {
  entity: EntityInfo;
  relationships: any[];
  directOwners: any[];
  indirectSummaries: any[];
  ownershipTruncated: boolean;
  evidence: EvidenceItem[];
  historyEntries: any[];
  canVerify: boolean;
}) {
  const [tab, setTab] = useState<Tab>("Ringkasan");

  const directorOf = relationships.filter((r) => r.relationshipType === "DIRECTOR_OF").length;
  const commissionerOf = relationships.filter((r) => r.relationshipType === "COMMISSIONER_OF").length;

  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-[var(--color-border)]" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-sm font-medium transition ${
              tab === t ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Ringkasan" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-sm text-[var(--color-muted)]">Total Hubungan</p>
              <p className="mt-1 text-2xl font-semibold">{relationships.length}</p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--color-muted)]">Direksi / Komisaris</p>
              <p className="mt-1 text-2xl font-semibold">
                {directorOf} / {commissionerOf}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--color-muted)]">Bukti Pendukung</p>
              <p className="mt-1 text-2xl font-semibold">{evidence.length}</p>
            </Card>
          </div>

          <Card>
            <CardHeader title="Informasi Entitas" />
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[var(--color-muted)]">Nama</dt>
                <dd className="font-medium text-[var(--color-text)]">{entity.displayName}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Nama Resmi/Legal</dt>
                <dd>{entity.legalName ?? "Belum tersedia"}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Jenis Entitas</dt>
                <dd>{ENTITY_TYPE_LABEL_ID[entity.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? entity.entityType}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Identifier</dt>
                <dd>{entity.identityNumber ?? "Belum tersedia"}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Status</dt>
                <dd>{ENTITY_STATUS_LABEL_ID[entity.status as keyof typeof ENTITY_STATUS_LABEL_ID] ?? entity.status}</dd>
              </div>
            </dl>
          </Card>

          {(entity.externalSystem || entity.notes) && (
            <Card>
              {entity.externalSystem && (
                <p className="text-sm">
                  <span className="text-[var(--color-muted)]">Referensi eksternal:</span> {entity.externalSystem}
                  {entity.externalEntityId ? ` / ${entity.externalEntityId}` : ""}
                  {entity.externalUrl && (
                    <>
                      {" "}
                      ·{" "}
                      <a href={entity.externalUrl} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline">
                        buka
                      </a>
                    </>
                  )}
                </p>
              )}
              {entity.notes && <p className="mt-2 text-sm text-[var(--color-muted)]">{entity.notes}</p>}
            </Card>
          )}
        </div>
      )}

      {tab === "Hubungan" && (
        <Card className="overflow-x-auto p-0">
          <RelationshipTable relationships={relationships} />
        </Card>
      )}

      {tab === "Kepemilikan" && (
        <OwnershipPanel directOwners={directOwners} indirectSummaries={indirectSummaries} truncated={ownershipTruncated} />
      )}

      {tab === "Bukti Pendukung" && (
        <Card>
          <EvidenceList items={evidence} canVerify={canVerify} showRelationshipContext />
        </Card>
      )}

      {tab === "Riwayat Aktivitas" && <HistoryTimeline entries={historyEntries} />}
    </div>
  );
}
