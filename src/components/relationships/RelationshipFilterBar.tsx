"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { RELATIONSHIP_TYPES, RELATIONSHIP_STATUSES } from "@/lib/enums";
import { RELATIONSHIP_TYPE_LABEL_ID, RELATIONSHIP_STATUS_LABEL_ID } from "@/lib/id";

export function RelationshipFilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <select className="input max-w-[220px]" value={searchParams.get("relationshipType") ?? ""} onChange={(e) => setParam("relationshipType", e.target.value)} aria-label="Jenis Hubungan">
        <option value="">Semua Jenis Hubungan</option>
        {RELATIONSHIP_TYPES.map((t) => (
          <option key={t} value={t}>
            {RELATIONSHIP_TYPE_LABEL_ID[t]}
          </option>
        ))}
      </select>
      <select className="input max-w-[180px]" value={searchParams.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)} aria-label="Status Verifikasi">
        <option value="">Semua Status</option>
        {RELATIONSHIP_STATUSES.map((s) => (
          <option key={s} value={s}>
            {RELATIONSHIP_STATUS_LABEL_ID[s]}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
        <input
          type="checkbox"
          checked={searchParams.get("includeHistory") === "true"}
          onChange={(e) => setParam("includeHistory", e.target.checked ? "true" : "")}
        />
        Sertakan riwayat (ditolak/digantikan)
      </label>
    </div>
  );
}
