"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AUDIT_ENTITY_TYPES } from "@/lib/enums";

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
    <select className="input max-w-[220px]" value={searchParams.get("entityType") ?? ""} onChange={(e) => setType(e.target.value)}>
      <option value="">All entity types</option>
      {AUDIT_ENTITY_TYPES.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </select>
  );
}
