"use client";

import { useState } from "react";
import { RelationshipTable } from "@/components/relationships/RelationshipTable";
import { OwnershipPanel } from "@/components/ownership/OwnershipPanel";
import { EvidenceList, type EvidenceItem } from "@/components/evidence/EvidenceList";
import { HistoryTimeline } from "@/components/HistoryTimeline";
import { Card } from "@/components/ui/Card";

const TABS = ["Overview", "Relationships", "Ownership", "Evidence", "History"] as const;
type Tab = (typeof TABS)[number];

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
  entity: { id: string; entityType: string; status: string; externalSystem: string | null; externalUrl: string | null; externalEntityId: string | null; notes: string | null };
  relationships: any[];
  directOwners: any[];
  indirectSummaries: any[];
  ownershipTruncated: boolean;
  evidence: EvidenceItem[];
  historyEntries: any[];
  canVerify: boolean;
}) {
  const [tab, setTab] = useState<Tab>("Overview");

  const shareholderCount = relationships.filter((r) => r.relationshipType === "SHAREHOLDER_OF" && r.targetEntity !== undefined).length;
  const directorOf = relationships.filter((r) => r.relationshipType === "DIRECTOR_OF").length;
  const commissionerOf = relationships.filter((r) => r.relationshipType === "COMMISSIONER_OF").length;

  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-[var(--color-border)]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-sm font-medium transition ${
              tab === t ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-sm text-[var(--color-muted)]">Relationships</p>
            <p className="mt-1 text-2xl font-semibold">{relationships.length}</p>
          </Card>
          <Card>
            <p className="text-sm text-[var(--color-muted)]">Directors / Commissioners</p>
            <p className="mt-1 text-2xl font-semibold">
              {directorOf} / {commissionerOf}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-[var(--color-muted)]">Evidence Records</p>
            <p className="mt-1 text-2xl font-semibold">{evidence.length}</p>
          </Card>
          {(entity.externalSystem || entity.notes) && (
            <Card className="sm:col-span-3">
              {entity.externalSystem && (
                <p className="text-sm">
                  <span className="text-[var(--color-muted)]">External reference:</span> {entity.externalSystem}
                  {entity.externalEntityId ? ` / ${entity.externalEntityId}` : ""}
                  {entity.externalUrl && (
                    <>
                      {" "}
                      ·{" "}
                      <a href={entity.externalUrl} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline">
                        open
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

      {tab === "Relationships" && (
        <Card className="overflow-x-auto p-0">
          <RelationshipTable relationships={relationships} />
        </Card>
      )}

      {tab === "Ownership" && (
        <OwnershipPanel directOwners={directOwners} indirectSummaries={indirectSummaries} truncated={ownershipTruncated} />
      )}

      {tab === "Evidence" && (
        <Card>
          <EvidenceList items={evidence} canVerify={canVerify} showRelationshipContext />
        </Card>
      )}

      {tab === "History" && <HistoryTimeline entries={historyEntries} />}
    </div>
  );
}
