# External Integrations

## Principle

This application does not couple its database, code, or runtime to `notary_aml`,
`notarist-rag-project`, or `notary_accounting`. It never queries their databases directly and
never imports their code. All it can hold is a **reference**: `externalSystem` +
`externalEntityId`/`externalDocumentId` + `externalUrl`, on both `Entity` and `Evidence`.

```
ExternalReference (conceptual, not a table — inlined fields):
  externalSystem    e.g. "notary_aml" | "notarist-rag" | "notary_accounting"
  externalEntityId / externalDocumentId
  externalUrl
```

These fields are free text, not validated against a live call to the other system — that is the
mechanism by which "the Graph must continue functioning if AML/RAG/Accounting are offline"
(Section 23) is actually true: there is no runtime dependency to fail. A broken or missing
external link shows as a plain (non-clickable, or dead-link-tolerant) reference in the UI, never a
500 error.

## Why no live API calls (yet)

No adapter/client code calling into the sibling systems' APIs exists in this repository, because
none of those systems currently expose a documented external API in this environment
(`notary_aml`/`notary_accounting`/the RAG project were inspected during discovery —
`docs/existing_domain_inventory.md` — and none currently need a live cross-app dependency added
for this MVP). If/when one of those systems exposes an API contract, an adapter should be added
under `src/lib/integrations/<system>.ts` with the same fail-gracefully contract:

- A failed or timed-out call must never surface as a 500 on a Graph page.
- The Graph's own data (entities/relationships/evidence/verification/audit) must remain fully
  usable with that integration down.
- No sibling system's business logic (AML risk scoring, OCR extraction, payment allocation) is
  ever reimplemented here — only its identifiers are referenced.

## Example reference shapes

```
AML:          externalSystem = "notary_aml",      externalEntityId = "<client id>"
RAG document: externalSystem = "notarist-rag",     externalDocumentId = "<document id>"
Accounting:   externalSystem = "notary_accounting", externalEntityId = "<client id>"
```
