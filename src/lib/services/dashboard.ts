import { prisma } from "../prisma";

// Every card here is a real query (Section 14) — no decorative/static
// numbers. Each card's count should correspond exactly to what its linked
// filtered list view would show.
export async function getDashboardSummary() {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [
    totalEntities,
    companies,
    people,
    activeRelationships,
    unverifiedRelationships,
    underReviewRelationships,
    evidencePendingVerification,
    recentlyChangedStructures,
  ] = await Promise.all([
    prisma.entity.count({ where: { status: { not: "MERGED" } } }),
    prisma.entity.count({ where: { entityType: "COMPANY", status: { not: "MERGED" } } }),
    prisma.entity.count({ where: { entityType: "PERSON", status: { not: "MERGED" } } }),
    prisma.relationship.count({
      where: { status: "VERIFIED", effectiveFrom: { lte: new Date() }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }] },
    }),
    prisma.relationship.count({ where: { status: "UNVERIFIED" } }),
    prisma.relationship.count({ where: { status: "UNDER_REVIEW" } }),
    prisma.evidence.count({ where: { verificationStatus: "UNVERIFIED" } }),
    prisma.relationship.count({
      where: {
        OR: [{ createdAt: { gte: fourteenDaysAgo } }, { AND: [{ status: "SUPERSEDED" }, { updatedAt: { gte: fourteenDaysAgo } }] }],
      },
    }),
  ]);

  return {
    totalEntities,
    companies,
    people,
    activeRelationships,
    unverifiedRelationships,
    underReviewRelationships,
    evidencePendingVerification,
    recentlyChangedStructures,
  };
}
