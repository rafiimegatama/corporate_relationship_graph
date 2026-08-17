# Relationship Semantics

Authoritative code: `src/lib/enums.ts` (`RELATIONSHIP_TYPE_RULES`). This document explains the
*why* behind each rule; the code is the enforced *what*.

## MVP relationship type selection

The master build prompt lists ten candidate types (OWNS, SHAREHOLDER_OF, DIRECTOR_OF,
COMMISSIONER_OF, REPRESENTS, BENEFICIAL_OWNER_OF, CONTROLS, RELATED_TO, PARTNER_OF, FOUNDER_OF)
and explicitly says not to implement all of them without justification. Six were implemented:

| Type | Included? | Reasoning |
|---|---|---|
| `SHAREHOLDER_OF` | Yes | Primary corporate-ownership edge. Indonesian notarial documents (Akta) use "Pemegang Saham" ("shareholder") as the operative legal term for corporate ownership, not generic "owns" — using this name keeps the model traceable to source documents. |
| `OWNS` | **No** (folded into `SHAREHOLDER_OF`) | A separate generic "OWNS" type would be semantically redundant with `SHAREHOLDER_OF` for the corporate-ownership case that dominates notarial work, and the spec's own worked example ("Jane OWNS 100% PT XYZ") is exactly a shareholding. Not adding a second type for the same fact avoids exactly the kind of duplicate-concept problem Section 30 warns about. |
| `DIRECTOR_OF` | Yes | Core governance fact, always present in an Akta Pendirian/Perubahan. |
| `COMMISSIONER_OF` | Yes | Distinct legal role from Director under Indonesian company law (Dewan Komisaris) — not interchangeable with Director. |
| `REPRESENTS` | Yes | Captures power-of-attorney / legal-representative relationships, which notaries handle constantly and which are structurally different from employment/governance roles (often narrower scope, often time-boxed). |
| `BENEFICIAL_OWNER_OF` | Yes | A distinct, explicitly-human-verified declaration of ultimate beneficial ownership — kept separate from calculated `SHAREHOLDER_OF` chains so "calculated" and "verified/declared" are never conflated (Section 11, `docs/OWNERSHIP_CALCULATION.md`). |
| `RELATED_TO` | Yes | Generic catch-all for informal-but-legally-relevant relationships (e.g. family relation affecting conflict of interest) that don't fit a structured type. Deliberately loose (no ownership, no evidence requirement) so it doesn't become a dumping ground that looks as authoritative as a structured relationship. |
| `CONTROLS` | **No** (deferred) | Overlaps heavily with `BENEFICIAL_OWNER_OF` + `SHAREHOLDER_OF` for every scenario seen so far (control via ownership, or via a verified UBO declaration). A non-ownership "control" concept (e.g. voting agreements) is a real future need but not yet demonstrated by this repository — add when a specific notarial scenario requires it, not speculatively. |
| `PARTNER_OF` | **No** (deferred) | No source-document evidence this repository has seen distinguishes "partner" from `SHAREHOLDER_OF` in a way that changes downstream calculation or verification behavior. |
| `FOUNDER_OF` | **No** (deferred) | Historical/informational fact, not something the ownership or governance calculations need to act on differently from an initial `SHAREHOLDER_OF`/`DIRECTOR_OF` record with an early `effectiveFrom`. |

## Per-type rule table

| Type | Source types | Target types | Ownership % | Evidence required to verify | Concurrent same-pair allowed | Ownership traversal | Transitive |
|---|---|---|---|---|---|---|---|
| `SHAREHOLDER_OF` | PERSON, COMPANY, LEGAL_ENTITY, ORGANIZATION, TRUST, FOUNDATION | COMPANY, LEGAL_ENTITY, ORGANIZATION | Required | Yes | No | **Yes** | **Yes** (multiplicative) |
| `DIRECTOR_OF` | PERSON | COMPANY, LEGAL_ENTITY, ORGANIZATION | Not used | Yes | No | No | No |
| `COMMISSIONER_OF` | PERSON | COMPANY, LEGAL_ENTITY, ORGANIZATION | Not used | Yes | No | No | No |
| `REPRESENTS` | PERSON | any entity type | Not used | Yes | **Yes** | No | No |
| `BENEFICIAL_OWNER_OF` | PERSON | COMPANY, LEGAL_ENTITY, ORGANIZATION | Optional | Yes | No | **No** (see below) | No |
| `RELATED_TO` | any entity type | any entity type | Not used | No | Yes | No | No |

"Concurrent same-pair allowed = No" is enforced by a partial unique DB index
(`relationship_no_concurrent_open_uq`) on `(source, target, type)` where `effective_to IS NULL`
and status is not terminal — a second *simultaneously open-ended* row for the same pair+type is
rejected; you supersede the existing one instead. **Known limitation**: this only catches two
concurrently *open-ended* rows, not arbitrary overlapping dated ranges (e.g. two closed historical
rows with overlapping-but-different date ranges) — acceptable for MVP since supersession is the
only sanctioned way to change an established fact, and it always closes the prior row's
`effectiveTo` when opening the new one.

### Why `BENEFICIAL_OWNER_OF` does not participate in ownership traversal

It is the *verified, declared output* of a beneficial-ownership determination — not an input to
the calculation. If it participated in traversal alongside `SHAREHOLDER_OF` chains, a verified UBO
declaration and the `SHAREHOLDER_OF` chain that produced it would double-count the same stake.
`getVerifiedBeneficialOwnership()` in `src/lib/services/ownership.ts` surfaces it as a separate,
explicitly-labeled field alongside — never merged into — the calculated indirect-ownership number.

## Direction and inverse

Every relationship is stored directionally (`source -> target`); there is no separate stored
inverse row. The UI derives the inverse phrasing for display (e.g. "PT ABC has shareholder Jane
Doe") from the same row — this is the single-source-of-truth principle applied to direction, not
just to the relationship's existence.
