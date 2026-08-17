"use client";

import { useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { ENTITY_TYPES, ENTITY_STATUSES } from "@/lib/enums";
import { ENTITY_TYPE_LABEL_ID, ENTITY_STATUS_LABEL_ID, UI_TEXT_ID } from "@/lib/id";
import { Button } from "@/components/ui/Button";

export function EntityFilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex max-w-md flex-1 gap-2">
        <input
          ref={searchInputRef}
          className="input"
          placeholder={UI_TEXT_ID.search.placeholder}
          aria-label={UI_TEXT_ID.search.title}
          defaultValue={searchParams.get("search") ?? ""}
          onKeyDown={(e) => {
            if (e.key === "Enter") setParam("search", (e.target as HTMLInputElement).value);
          }}
        />
        <Button variant="secondary" onClick={() => setParam("search", searchInputRef.current?.value ?? "")} aria-label={UI_TEXT_ID.search.button}>
          <Search size={15} />
          {UI_TEXT_ID.search.button}
        </Button>
      </div>
      <select className="input max-w-[180px]" value={searchParams.get("entityType") ?? ""} onChange={(e) => setParam("entityType", e.target.value)} aria-label="Jenis Entitas">
        <option value="">Semua Jenis</option>
        {ENTITY_TYPES.map((t) => (
          <option key={t} value={t}>
            {ENTITY_TYPE_LABEL_ID[t]}
          </option>
        ))}
      </select>
      <select className="input max-w-[160px]" value={searchParams.get("status") ?? ""} onChange={(e) => setParam("status", e.target.value)} aria-label="Status">
        <option value="">Semua Status</option>
        {ENTITY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {ENTITY_STATUS_LABEL_ID[s]}
          </option>
        ))}
      </select>
    </div>
  );
}
