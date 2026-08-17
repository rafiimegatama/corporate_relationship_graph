"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { ENTITY_TYPE_LABEL_ID, UI_TEXT_ID } from "@/lib/id";

interface EntityOption {
  id: string;
  displayName: string;
  entityType: string;
}

// Debounced search-as-you-type picker over GET /api/entities?search= — used
// anywhere a relationship or path search needs to reference an entity by
// name instead of a raw UUID.
export function EntityPicker({ label, value, onChange }: { label: string; value: EntityOption | null; onChange: (entity: EntityOption | null) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<EntityOption[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!query) return;
    const handle = setTimeout(() => {
      api.get<{ items: EntityOption[] }>(`/api/entities?search=${encodeURIComponent(query)}&limit=10`).then((res) => setResults(res.items));
    }, 250);
    return () => clearTimeout(handle);
  }, [query]);

  // Derived at render time instead of resetting `results` state when the
  // query clears — avoids a synchronous setState in the effect above for a
  // value render can just compute directly.
  const visibleResults = query ? results : [];

  return (
    <div className="relative flex flex-col gap-1 text-sm">
      <span>{label}</span>
      {value ? (
        <div className="input flex items-center justify-between">
          <span>
            {value.displayName} <span className="text-xs text-[var(--color-muted)]">({ENTITY_TYPE_LABEL_ID[value.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? value.entityType})</span>
          </span>
          <button type="button" onClick={() => onChange(null)} className="text-xs text-[var(--color-primary)]">
            Ubah
          </button>
        </div>
      ) : (
        <>
          <input
            className="input"
            value={query}
            placeholder={UI_TEXT_ID.search.placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
          />
          {open && visibleResults.length > 0 && (
            <ul className="absolute top-full z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--radius-control)] border border-[var(--color-border)] bg-white shadow-lg">
              {visibleResults.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                    onClick={() => {
                      onChange(r);
                      setQuery("");
                      setResults([]);
                      setOpen(false);
                    }}
                  >
                    {r.displayName} <span className="text-xs text-[var(--color-muted)]">({ENTITY_TYPE_LABEL_ID[r.entityType as keyof typeof ENTITY_TYPE_LABEL_ID] ?? r.entityType})</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
