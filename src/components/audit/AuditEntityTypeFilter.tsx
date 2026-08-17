"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AUDIT_ENTITY_TYPES } from "@/lib/enums";
import { AUDIT_ENTITY_TYPE_LABEL_ID } from "@/lib/id";

export function AuditEntityTypeFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setType(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("entityType", value);
    else params.delete("entityType");
    params.delete("entityId");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <select className="input max-w-[220px]" value={searchParams.get("entityType") ?? ""} onChange={(e) => setType(e.target.value)} aria-label="Jenis Entitas">
      <option value="">Semua Jenis Entitas</option>
      {AUDIT_ENTITY_TYPES.map((t) => (
        <option key={t} value={t}>
          {AUDIT_ENTITY_TYPE_LABEL_ID[t]}
        </option>
      ))}
    </select>
  );
}
