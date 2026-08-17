import { apiSuccess, withApiHandler } from "@/lib/apiResponse";
import { getCurrentSession } from "@/lib/currentUser";
import { requirePermission } from "@/lib/permissions";
import { findEntity, updateEntity } from "@/lib/services/entity";
import { optionalString } from "@/lib/validators";
import { ApiError } from "@/lib/apiResponse";
import { ENTITY_STATUSES } from "@/lib/enums";

export async function GET(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    getCurrentSession(request);
    const entity = await findEntity(params.id);
    return apiSuccess(entity);
  });
}

export async function PATCH(request: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  return withApiHandler(async () => {
    const params = await paramsPromise;
    const session = getCurrentSession(request);
    requirePermission(session, "EDIT");

    const body = await request.json();
    if (body.status !== undefined && body.status !== "ACTIVE" && body.status !== "INACTIVE") {
      throw new ApiError("VALIDATION_ERROR", `status must be one of: ${ENTITY_STATUSES.filter((s) => s !== "MERGED").join(", ")}.`);
    }
    const entity = await updateEntity(
      params.id,
      {
        displayName: optionalString(body.displayName),
        legalName: body.legalName === null ? null : optionalString(body.legalName),
        identityNumber: body.identityNumber === null ? null : optionalString(body.identityNumber),
        status: body.status,
        externalSystem: body.externalSystem === null ? null : optionalString(body.externalSystem),
        externalEntityId: body.externalEntityId === null ? null : optionalString(body.externalEntityId),
        externalUrl: body.externalUrl === null ? null : optionalString(body.externalUrl),
        notes: body.notes === null ? null : optionalString(body.notes),
      },
      session.staffId
    );
    return apiSuccess(entity, "Entity updated.");
  });
}
