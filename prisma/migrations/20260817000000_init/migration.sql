-- CreateTable
CREATE TABLE "entity" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entity_type" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "legal_name" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "identity_number" TEXT,
    "external_system" TEXT,
    "external_entity_id" TEXT,
    "external_url" TEXT,
    "notes" TEXT,
    "merged_into_entity_id" UUID,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationship" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_entity_id" UUID NOT NULL,
    "target_entity_id" UUID NOT NULL,
    "relationship_type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "ownership_percentage" DECIMAL(5,2),
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_by" TEXT,
    "verified_at" TIMESTAMP(3),
    "rejected_reason" TEXT,
    "supersedes_relationship_id" UUID,

    CONSTRAINT "relationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "relationship_id" UUID NOT NULL,
    "document_reference" TEXT,
    "document_type" TEXT,
    "document_number" TEXT,
    "document_date" DATE,
    "page_number" INTEGER,
    "external_system" TEXT,
    "external_document_id" TEXT,
    "external_url" TEXT,
    "verification_status" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "verified_by" TEXT,
    "verified_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previous_value" JSONB,
    "new_value" JSONB,
    "reason" TEXT,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "pin_hash" TEXT NOT NULL,
    "pin_salt" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'VIEWER',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "staff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "entity_entity_type_idx" ON "entity"("entity_type");

-- CreateIndex
CREATE INDEX "entity_status_idx" ON "entity"("status");

-- CreateIndex
CREATE INDEX "entity_display_name_idx" ON "entity"("display_name");

-- CreateIndex
CREATE INDEX "entity_external_system_external_entity_id_idx" ON "entity"("external_system", "external_entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "relationship_supersedes_relationship_id_key" ON "relationship"("supersedes_relationship_id");

-- CreateIndex
CREATE INDEX "relationship_source_entity_id_idx" ON "relationship"("source_entity_id");

-- CreateIndex
CREATE INDEX "relationship_target_entity_id_idx" ON "relationship"("target_entity_id");

-- CreateIndex
CREATE INDEX "relationship_relationship_type_idx" ON "relationship"("relationship_type");

-- CreateIndex
CREATE INDEX "relationship_status_idx" ON "relationship"("status");

-- CreateIndex
CREATE INDEX "relationship_effective_from_idx" ON "relationship"("effective_from");

-- CreateIndex
CREATE INDEX "relationship_effective_to_idx" ON "relationship"("effective_to");

-- CreateIndex
CREATE INDEX "relationship_source_entity_id_target_entity_id_idx" ON "relationship"("source_entity_id", "target_entity_id");

-- CreateIndex
CREATE INDEX "relationship_target_entity_id_relationship_type_status_idx" ON "relationship"("target_entity_id", "relationship_type", "status");

-- CreateIndex
CREATE INDEX "evidence_relationship_id_idx" ON "evidence"("relationship_id");

-- CreateIndex
CREATE INDEX "evidence_verification_status_idx" ON "evidence"("verification_status");

-- CreateIndex
CREATE INDEX "audit_log_entity_type_entity_id_occurred_at_idx" ON "audit_log"("entity_type", "entity_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "staff_name_key" ON "staff"("name");

-- AddForeignKey
ALTER TABLE "entity" ADD CONSTRAINT "entity_merged_into_entity_id_fkey" FOREIGN KEY ("merged_into_entity_id") REFERENCES "entity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_supersedes_relationship_id_fkey" FOREIGN KEY ("supersedes_relationship_id") REFERENCES "relationship"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_source_entity_id_fkey" FOREIGN KEY ("source_entity_id") REFERENCES "entity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_target_entity_id_fkey" FOREIGN KEY ("target_entity_id") REFERENCES "entity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_relationship_id_fkey" FOREIGN KEY ("relationship_id") REFERENCES "relationship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ================================================================
-- Hand-authored additions below this line — not expressible in Prisma's
-- schema language. Keep in sync with prisma/schema.prisma's field comments
-- and docs/RELATIONSHIP_SEMANTICS.md whenever either changes.
-- ================================================================

-- Enum-like CHECK constraints -------------------------------------------

ALTER TABLE "entity" ADD CONSTRAINT "entity_entity_type_check"
  CHECK ("entity_type" IN ('PERSON','COMPANY','LEGAL_ENTITY','ORGANIZATION','FOUNDATION','ASSOCIATION','TRUST','OTHER'));

ALTER TABLE "entity" ADD CONSTRAINT "entity_status_check"
  CHECK ("status" IN ('ACTIVE','INACTIVE','MERGED'));

-- MERGED status and merged_into_entity_id must move together — Section 22
-- (merge is a status change + pointer, never a delete).
ALTER TABLE "entity" ADD CONSTRAINT "entity_merged_consistency_check"
  CHECK (("status" = 'MERGED' AND "merged_into_entity_id" IS NOT NULL)
      OR ("status" != 'MERGED' AND "merged_into_entity_id" IS NULL));

ALTER TABLE "entity" ADD CONSTRAINT "entity_not_self_merged_check"
  CHECK ("merged_into_entity_id" IS NULL OR "merged_into_entity_id" != "id");

ALTER TABLE "relationship" ADD CONSTRAINT "relationship_type_check"
  CHECK ("relationship_type" IN ('SHAREHOLDER_OF','DIRECTOR_OF','COMMISSIONER_OF','REPRESENTS','BENEFICIAL_OWNER_OF','RELATED_TO'));

ALTER TABLE "relationship" ADD CONSTRAINT "relationship_status_check"
  CHECK ("status" IN ('UNVERIFIED','UNDER_REVIEW','VERIFIED','REJECTED','SUPERSEDED'));

-- Section 8: source != target where appropriate — no relationship type in
-- this schema is legitimately reflexive.
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_no_self_reference_check"
  CHECK ("source_entity_id" != "target_entity_id");

-- Section 8: 0 <= ownership_percentage <= 100.
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_ownership_percentage_range_check"
  CHECK ("ownership_percentage" IS NULL OR ("ownership_percentage" >= 0 AND "ownership_percentage" <= 100));

-- Section 8: effective_to >= effective_from.
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_effective_range_check"
  CHECK ("effective_to" IS NULL OR "effective_to" >= "effective_from");

-- docs/RELATIONSHIP_SEMANTICS.md: only these two types carry a meaningful
-- ownership percentage (defense in depth alongside the service-layer check).
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_ownership_percentage_type_check"
  CHECK ("ownership_percentage" IS NULL OR "relationship_type" IN ('SHAREHOLDER_OF','BENEFICIAL_OWNER_OF'));

ALTER TABLE "relationship" ADD CONSTRAINT "relationship_verified_fields_check"
  CHECK ("status" != 'VERIFIED' OR ("verified_by" IS NOT NULL AND "verified_at" IS NOT NULL));

ALTER TABLE "relationship" ADD CONSTRAINT "relationship_rejected_reason_check"
  CHECK ("status" != 'REJECTED' OR "rejected_reason" IS NOT NULL);

ALTER TABLE "evidence" ADD CONSTRAINT "evidence_verification_status_check"
  CHECK ("verification_status" IN ('UNVERIFIED','VERIFIED','REJECTED'));

ALTER TABLE "evidence" ADD CONSTRAINT "evidence_verified_fields_check"
  CHECK ("verification_status" != 'VERIFIED' OR ("verified_by" IS NOT NULL AND "verified_at" IS NOT NULL));

ALTER TABLE "staff" ADD CONSTRAINT "staff_role_check"
  CHECK ("role" IN ('VIEWER','EDITOR','VERIFIER','ADMIN'));

ALTER TABLE "staff" ADD CONSTRAINT "staff_status_check"
  CHECK ("status" IN ('ACTIVE','INACTIVE'));

ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_entity_type_check"
  CHECK ("entity_type" IN ('ENTITY','RELATIONSHIP','EVIDENCE','STAFF'));

ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_action_check"
  CHECK ("action" IN (
    'ENTITY_CREATED','ENTITY_UPDATED','ENTITY_MERGED',
    'RELATIONSHIP_CREATED','RELATIONSHIP_UPDATED','RELATIONSHIP_VERIFIED',
    'RELATIONSHIP_REJECTED','RELATIONSHIP_SUPERSEDED',
    'EVIDENCE_ADDED','EVIDENCE_VERIFIED','EVIDENCE_REJECTED',
    'STAFF_CREATED','STAFF_UPDATED'
  ));

-- Concurrency rule (Section 7 / docs/RELATIONSHIP_SEMANTICS.md) ---------
-- For types where a source/target pair must not have two simultaneously
-- open-ended active relationships (SHAREHOLDER_OF, DIRECTOR_OF,
-- COMMISSIONER_OF, BENEFICIAL_OWNER_OF), a partial unique index blocks a
-- second concurrently-open row for the same pair+type. A closed
-- (effective_to set) historical row never conflicts, and REPRESENTS /
-- RELATED_TO deliberately allow concurrency (documented limitation: this
-- catches "two simultaneously open-ended" rows, not arbitrary overlapping
-- dated ranges — see docs/RELATIONSHIP_SEMANTICS.md).
CREATE UNIQUE INDEX "relationship_no_concurrent_open_uq"
  ON "relationship" ("source_entity_id", "target_entity_id", "relationship_type")
  WHERE "effective_to" IS NULL
    AND "status" IN ('UNVERIFIED','UNDER_REVIEW','VERIFIED')
    AND "relationship_type" IN ('SHAREHOLDER_OF','DIRECTOR_OF','COMMISSIONER_OF','BENEFICIAL_OWNER_OF');

-- Triggers ----------------------------------------------------------------

-- Generic updated_at bump, applied to every mutable table that has the column.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW."updated_at" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "entity_set_updated_at" BEFORE UPDATE ON "entity"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER "relationship_set_updated_at" BEFORE UPDATE ON "relationship"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER "staff_set_updated_at" BEFORE UPDATE ON "staff"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Immutable append-only audit log — CLAUDE.md §5.6 / Section 21. Blocks
-- UPDATE and DELETE at the database level so no application bug (or
-- direct psql access) can silently rewrite history.
CREATE OR REPLACE FUNCTION prevent_update_delete() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION '% on % is not allowed: audit_log is append-only', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "audit_log_prevent_update" BEFORE UPDATE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

CREATE TRIGGER "audit_log_prevent_delete" BEFORE DELETE ON "audit_log"
  FOR EACH ROW EXECUTE FUNCTION prevent_update_delete();

