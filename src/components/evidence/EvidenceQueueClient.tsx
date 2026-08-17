"use client";

import { useRouter } from "next/navigation";
import { EvidenceList, type EvidenceItem } from "./EvidenceList";

export function EvidenceQueueClient({ items, canVerify }: { items: EvidenceItem[]; canVerify: boolean }) {
  const router = useRouter();
  return <EvidenceList items={items} canVerify={canVerify} showRelationshipContext onChanged={() => router.refresh()} />;
}
