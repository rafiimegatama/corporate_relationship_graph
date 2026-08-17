// Single source of truth for Indonesian display labels. The domain model,
// enum values, and API stay in English internally (CLAUDE.md / P0 spec
// Step 3: "keep the code/domain model stable") — only what staff actually
// read is Indonesian, and it comes from exactly one place so terminology
// never drifts between screens (Badge, filters, forms, drawers all import
// from here instead of translating ad hoc).
import type {
  EntityType,
  EntityStatus,
  RelationshipType,
  RelationshipStatus,
  EvidenceVerificationStatus,
  StaffRole,
  AuditEntityType,
  AuditAction,
} from "./enums";

export const ENTITY_TYPE_LABEL_ID: Record<EntityType, string> = {
  PERSON: "Individu",
  COMPANY: "Perusahaan",
  LEGAL_ENTITY: "Badan Hukum",
  ORGANIZATION: "Organisasi",
  FOUNDATION: "Yayasan",
  ASSOCIATION: "Perkumpulan",
  TRUST: "Trust",
  OTHER: "Lainnya",
};

export const ENTITY_STATUS_LABEL_ID: Record<EntityStatus, string> = {
  ACTIVE: "Aktif",
  INACTIVE: "Tidak Aktif",
  MERGED: "Digabungkan",
};

// docs/RELATIONSHIP_SEMANTICS.md documents the English names; these are
// the Indonesian labels shown to staff. BENEFICIAL_OWNER_OF maps to
// "Pengendali" per the spec's own Controller -> Pengendali mapping.
export const RELATIONSHIP_TYPE_LABEL_ID: Record<RelationshipType, string> = {
  SHAREHOLDER_OF: "Pemegang Saham",
  DIRECTOR_OF: "Direksi",
  COMMISSIONER_OF: "Komisaris",
  REPRESENTS: "Perwakilan",
  BENEFICIAL_OWNER_OF: "Pengendali (Pemilik Manfaat)",
  RELATED_TO: "Hubungan Lain",
};

// Short form for tight spaces (graph edge labels, node chips).
export const RELATIONSHIP_TYPE_LABEL_SHORT_ID: Record<RelationshipType, string> = {
  SHAREHOLDER_OF: "Pemegang Saham",
  DIRECTOR_OF: "Direksi",
  COMMISSIONER_OF: "Komisaris",
  REPRESENTS: "Perwakilan",
  BENEFICIAL_OWNER_OF: "Pengendali",
  RELATED_TO: "Terkait",
};

export const RELATIONSHIP_STATUS_LABEL_ID: Record<RelationshipStatus, string> = {
  UNVERIFIED: "Belum Diverifikasi",
  UNDER_REVIEW: "Sedang Ditinjau",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
  SUPERSEDED: "Digantikan",
};

export const EVIDENCE_STATUS_LABEL_ID: Record<EvidenceVerificationStatus, string> = {
  UNVERIFIED: "Belum Diverifikasi",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
};

export const AUDIT_ENTITY_TYPE_LABEL_ID: Record<AuditEntityType, string> = {
  ENTITY: "Entitas",
  RELATIONSHIP: "Hubungan",
  EVIDENCE: "Bukti Pendukung",
  STAFF: "Staf",
};

export const AUDIT_ACTION_LABEL_ID: Record<AuditAction, string> = {
  ENTITY_CREATED: "Entitas Dibuat",
  ENTITY_UPDATED: "Entitas Diperbarui",
  ENTITY_MERGED: "Entitas Digabungkan",
  RELATIONSHIP_CREATED: "Hubungan Dibuat",
  RELATIONSHIP_UPDATED: "Hubungan Diperbarui",
  RELATIONSHIP_VERIFIED: "Hubungan Diverifikasi",
  RELATIONSHIP_REJECTED: "Hubungan Ditolak",
  RELATIONSHIP_SUPERSEDED: "Hubungan Digantikan",
  EVIDENCE_ADDED: "Bukti Ditambahkan",
  EVIDENCE_VERIFIED: "Bukti Diverifikasi",
  EVIDENCE_REJECTED: "Bukti Ditolak",
  STAFF_CREATED: "Staf Dibuat",
  STAFF_UPDATED: "Staf Diperbarui",
};

export const STAFF_ROLE_LABEL_ID: Record<StaffRole, string> = {
  VIEWER: "Peninjau",
  EDITOR: "Editor",
  VERIFIER: "Verifikator",
  ADMIN: "Admin",
};

// Controlled visual vocabulary for verification-style statuses (Step 10):
// checkmark/warning/cross/dash, never color alone. Applies to both
// Relationship.status and Evidence.verificationStatus since they share the
// same three "is this fact confirmed" states plus two relationship-only
// terminal states.
export interface StatusVisual {
  label: string;
  icon: "check" | "warning" | "cross" | "dash";
  tone: "success" | "warning" | "danger" | "muted" | "info";
}

const STATUS_VISUALS_ID: Record<string, StatusVisual> = {
  VERIFIED: { label: "Terverifikasi", icon: "check", tone: "success" },
  ACTIVE: { label: "Aktif", icon: "check", tone: "success" },
  UNVERIFIED: { label: "Perlu Diverifikasi", icon: "warning", tone: "warning" },
  UNDER_REVIEW: { label: "Sedang Ditinjau", icon: "warning", tone: "info" },
  REJECTED: { label: "Ditolak", icon: "cross", tone: "danger" },
  SUPERSEDED: { label: "Digantikan", icon: "dash", tone: "muted" },
  INACTIVE: { label: "Tidak Aktif", icon: "dash", tone: "muted" },
  MERGED: { label: "Digabungkan", icon: "dash", tone: "muted" },
};

export function statusVisualId(status: string): StatusVisual {
  return STATUS_VISUALS_ID[status] ?? { label: status, icon: "dash", tone: "muted" };
}

// Precise wording (Step 10): this app's "Terverifikasi" means an internal
// staff decision, never a government/legal certification. Surfaced next to
// the primary verification action so the distinction isn't lost in a
// one-word badge.
export const VERIFICATION_SCOPE_NOTE_ID = "Terverifikasi secara internal oleh staf kantor, bukan oleh instansi pemerintah.";

// Shared UI copy (Step 12/13) — kept here, not scattered per-component, so
// wording stays consistent across screens that show the same situation.
export const UI_TEXT_ID = {
  search: {
    title: "Cari Entitas",
    placeholder: "Cari nama entitas, identifier, atau referensi...",
    button: "Cari",
    noResults: "Entitas tidak ditemukan.",
    noResultsHint: "Coba kata kunci lain atau ubah filter jenis/status.",
  },
  loading: "Memuat data...",
  error: {
    generic: "Terjadi kesalahan.",
    retry: "Coba lagi",
    entityLoad: "Data entitas tidak dapat dimuat.",
    relationshipLoad: "Data hubungan tidak dapat dimuat.",
  },
  graph: {
    empty: "Belum ada hubungan untuk ditampilkan.",
    emptyHint: "Cari entitas di atas untuk mulai menjelajah petanya.",
    resetView: "Atur Ulang Tampilan",
    resetFilter: "Reset Filter",
    activeFilters: "Filter aktif",
    clearAll: "Hapus semua",
  },
  evidence: {
    empty: "Belum ada bukti pendukung.",
    emptyLinked: "Belum ada bukti pendukung yang terhubung.",
    connect: "Hubungkan Bukti",
  },
  verification: {
    empty: "Tidak ada hubungan yang memerlukan verifikasi.",
  },
} as const;
