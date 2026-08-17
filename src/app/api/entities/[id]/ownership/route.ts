import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import {
  calculateDirectOwnership,
  calculateIndirectOwnership,
  getVerifiedBeneficialOwnership,
  findOwnershipPaths,
} from "@/lib/services/ownership";

// Every result is explainable (path + evidence + verification), never a
// bare number — see docs/OWNERSHIP_CALCULATION.md. "Calculated" is never
// relabeled "confirmed" here; verifiedDeclarations are a distinct field.
//
// Optional ?sourceEntityId=... narrows to "how does X own this entity"
// (Section 18) instead of "who owns this entity at all".
export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const { searchParams } = new URL(request.url);
    const asOfDateParam = searchParams.get("asOfDate");
    const asOfDate = asOfDateParam ? new Date(asOfDateParam) : new Date();
    const sourceEntityId = searchParams.get("sourceEntityId");

    if (sourceEntityId) {
      const [paths, declarations] = await Promise.all([
        findOwnershipPaths(sourceEntityId, params.id, asOfDate),
        getVerifiedBeneficialOwnership(sourceEntityId, params.id, asOfDate),
      ]);
      return apiSuccess({
        asOfDate,
        sourceEntityId,
        calculatedPaths: paths.paths,
        truncated: paths.truncated,
        verifiedBeneficialOwnerDeclarations: declarations,
      });
    }

    const [direct, indirect] = await Promise.all([
      calculateDirectOwnership(params.id, asOfDate),
      calculateIndirectOwnership(params.id, asOfDate),
    ]);

    const verifiedDeclarations = await Promise.all(
      indirect.summaries.map(async (summary) => ({
        rootEntityId: summary.rootEntity.id,
        declarations: await getVerifiedBeneficialOwnership(summary.rootEntity.id, params.id, asOfDate),
      }))
    );

    return apiSuccess({
      asOfDate,
      directOwners: direct,
      calculatedIndirectOwnership: indirect.summaries,
      indirectTraversalTruncated: indirect.truncated,
      verifiedBeneficialOwnerDeclarations: verifiedDeclarations.filter((d) => d.declarations.length > 0),
    });
  });
}
