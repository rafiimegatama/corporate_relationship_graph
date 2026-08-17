"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ENTITY_TYPES, ENTITY_STATUSES } from "@/lib/enums";

export function EntityFilterBar() {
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
      <input
        className="input max-w-xs"
        placeholder="Search by name or identity number..."
        defaultValue={searchParams.get("search") ?? ""}
        onKeyDown={(e) => {
          if (e.key === "Enter") setParam("search", (e.target as HTMLInputElement).value);
        }}
      />
      <select className="input max-w-[180px]" value={searchParams.get("entityType") ?? ""} onChange={(e) => setParam("entityType", e.target.value)}>
        <option value="">All types</option>
        {ENTITY_TYPES.map((t) => (
          <option key={t} value={t}>
            {t.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <select className="input max-w-[160px]" value={searchParams.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)}>
        <option value="">All statuses</option>
        {ENTITY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
