# Ownership Calculation

Canonical implementation: `src/lib/services/ownership.ts`. Deterministic, no LLM involvement
anywhere in this file (`CLAUDE.md` §3/§5.4).

## The core rule: multiplication along a chain

```
Jane  -- 100% --> PT XYZ  -- 80% --> PT ABC
Jane's calculated indirect ownership of PT ABC = 100% x 80% = 80%
```

```
Jane  -- 60% --> PT XYZ  -- 80% --> PT ABC
Jane's calculated indirect ownership of PT ABC = 60% x 80% = 48%
```

Both examples are asserted against a real database in `tests/ownership.test.ts`
("100% x 80% = 80%" / "60% x 80% = 48%"), not just documented.

## Aggregation across multiple paths

When the same ultimate/root owner reaches the target entity via two or more **independent**
`SHAREHOLDER_OF` chains, their cumulative percentages are **summed** for that root owner — an
owner who genuinely holds stakes via two separate chains holds the sum of both. Percentages are
**never** summed across *different* root owners (that would be nonsensical — see
`tests/ownership.test.ts` "sums percentages across two independent paths from the same root
owner").

If a root owner's total exceeds 100% (only possible from conflicting/overlapping verified data —
e.g. two chains that shouldn't both be true), the result carries a `dataQualityWarning` string
instead of being silently clamped or summed away. This surfaces a real data problem to a human
instead of hiding it (Section 11: "do not blindly sum percentages across arbitrary graph paths").

## Only `SHAREHOLDER_OF` participates

`calculateIndirectOwnership`/`findOwnershipPaths` walk only edges where
`RELATIONSHIP_TYPE_RULES[type].ownershipTraversalParticipant === true` — currently only
`SHAREHOLDER_OF`. `BENEFICIAL_OWNER_OF` is deliberately excluded (see
`docs/RELATIONSHIP_SEMANTICS.md` for why) and is surfaced as a separate
`verifiedBeneficialOwnerDeclarations` field instead of being merged into the calculated number.

## Every result is explainable

No API response or UI panel shows a bare percentage. Every ownership figure carries:

- The full chain of `Entity`s and `Relationship`s that produced it (`OwnershipPathStep[]`)
- Each step's verification status (so a chain built partly from `UNVERIFIED` relationships is
  visibly different from a fully `VERIFIED` chain, not indistinguishable)
- Each step's count of `VERIFIED` evidence records
- The `asOfDate` the calculation was run against

This is enforced by return type, not just convention: `calculateDirectOwnership` and
`calculateIndirectOwnership` cannot return a number without the accompanying `OwnershipPathStep`/
`OwnershipSummary` structure (see the interfaces in `src/lib/services/ownership.ts`).

## Labeling: "calculated" vs "confirmed"

Every calculated result is labeled "Calculated indirect ownership" in both the API response
naming (`calculatedIndirectOwnership`, `calculatedPaths`) and the UI (`OwnershipPanel.tsx`). The
UI explicitly states "not a confirmed beneficial-owner determination unless separately verified."
A calculated chain becomes an authoritative "confirmed" fact only when a human records an explicit
`BENEFICIAL_OWNER_OF` relationship and verifies it through the normal verification workflow
(`docs/EVIDENCE_MODEL.md`) — the calculation engine itself never promotes its own output to
"confirmed" status (Section 11/Section 20 human-verification principle).

## Bounded traversal

Same depth/node caps as generic graph traversal — see `docs/GRAPH_MODEL.md`. Cycle safety is
verified in `tests/ownership.test.ts` ("does not traverse through a cycle infinitely").
