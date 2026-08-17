# Evidence and Verification

## Evidence

`Evidence` supports a `Relationship`. It is a **reference**, not a document store:
`documentReference`/`documentType`/`documentNumber`/`documentDate`/`pageNumber` describe the
source document in free text (e.g. "Akta Perubahan No. 12/2025", page 17); `externalSystem`/
`externalDocumentId`/`externalUrl` optionally point into an external document/RAG system.

**This application does not implement OCR, ingestion, embeddings, or retrieval** (`CLAUDE.md`
§2). If the external RAG system is offline or simply not deployed yet, evidence rows using only
the free-text fields remain fully functional — verification, audit, and display all work without
any external dependency (Section 23: "Integration failure must fail gracefully").

Evidence has its own lightweight verification state, independent of the relationship's:

```
UNVERIFIED -> VERIFIED
UNVERIFIED -> REJECTED
```

## Relationship verification state machine

```
UNVERIFIED -> UNDER_REVIEW -> VERIFIED
UNDER_REVIEW -> REJECTED
VERIFIED -> SUPERSEDED (via supersedeRelationship(), which also creates a new UNVERIFIED row)
```

`verifyRelationship()` (`src/lib/services/relationship.ts`) is also directly callable from
`UNVERIFIED` (skipping `UNDER_REVIEW`) — `UNDER_REVIEW` is an optional "I'm actively looking at
this" marker, not a mandatory gate, since requiring two clicks for every straightforward
verification would add friction without a corresponding notary-office need demonstrated in this
repository. `markUnderReview()`, `verifyRelationship()`, `rejectRelationship()`, and
`supersedeRelationship()` are the sole entry points that mutate `status` — there is no other code
path that sets a relationship's status.

**Evidence requirement**: for relationship types where `RELATIONSHIP_TYPE_RULES[type]
.evidenceRequiredForVerification` is true (all types except `RELATED_TO` — see
`docs/RELATIONSHIP_SEMANTICS.md`), `verifyRelationship()` throws `EVIDENCE_REQUIRED` unless at
least one attached `Evidence` row already has `verificationStatus = VERIFIED`. Verified live in
`tests/relationship-verification.test.ts`.

**Rejection requires a reason** — enforced both in the service (`ApiError` if blank) and by a DB
CHECK constraint (`relationship_rejected_reason_check`), so no code path can reach `REJECTED`
without recording why.

**Verification never happens automatically.** No relationship is created, imported, or superseded
in a `VERIFIED` state — every path to `VERIFIED` requires an explicit authenticated action by a
staff member holding the `VERIFY` permission (`src/lib/permissions.ts`), recorded with
`verifiedBy`/`verifiedAt` (Section 20: "Do not automatically mark relationships VERIFIED merely
because they were created").

## Who can do what

| Action | Minimum role |
|---|---|
| View | VIEWER |
| Create entity/relationship, add evidence | EDITOR |
| Start review, verify, reject, supersede | VERIFIER |
| Merge entities | ADMIN |
| Manage staff accounts | ADMIN |

See `src/lib/permissions.ts` for the full deterministic map and `docs/ARCHITECTURE.md` for why
it's a flat lookup table rather than a policy engine.
