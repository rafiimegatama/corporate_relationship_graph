"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { EVIDENCE_VERIFICATION_STATUSES } from "@/lib/enums";
import { EVIDENCE_STATUS_LABEL_ID } from "@/lib/id";

export function EvidenceStatusFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setStatus(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("status", value);
    else params.delete("status");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <select className="input max-w-[200px]" value={searchParams.get("status") ?? ""} onChange={(e) => setStatus(e.target.value)} aria-label="Status Verifikasi">
      <option value="">Semua Status</option>
      {EVIDENCE_VERIFICATION_STATUSES.map((s) => (
        <option key={s} value={s}>
          {EVIDENCE_STATUS_LABEL_ID[s]}
        </option>
      ))}
    </select>
  );
}
