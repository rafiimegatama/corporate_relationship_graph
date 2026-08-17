import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { addEvidence, listEvidenceForRelationship } from "@/lib/services/evidence";
import { optionalString, optionalDate } from "@/lib/validators";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const evidence = await listEvidenceForRelationship(params.id);
    return apiSuccess(evidence);
  });
}

export async function POST(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "CREATE");
    const body = await request.json();
    const evidence = await addEvidence(
      params.id,
      {
        documentReference: optionalString(body.documentReference),
        documentType: optionalString(body.documentType),
        documentNumber: optionalString(body.documentNumber),
        documentDate: optionalDate(body.documentDate, "documentDate"),
        pageNumber: typeof body.pageNumber === "number" ? body.pageNumber : undefined,
        externalSystem: optionalString(body.externalSystem),
        externalDocumentId: optionalString(body.externalDocumentId),
        externalUrl: optionalString(body.externalUrl),
        notes: optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(evidence, "Evidence added.", 201);
  });
}
