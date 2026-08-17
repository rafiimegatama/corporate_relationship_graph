import { prisma } from "../prisma";
import { ApiError } from "../apiResponse";
import { writeAuditLog } from "./audit";
import { hashPin } from "../session";
import type { StaffRole, StaffStatus } from "../enums";

export async function listStaffMinimal() {
  return prisma.staff.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function listStaffFull() {
  return prisma.staff.findMany({
    select: { id: true, name: true, role: true, status: true, createdAt: true },
    orderBy: { name: "asc" },
  });
}

export async function createStaff(params: { name: string; pin: string; role: StaffRole }, actorUserId: string) {
  const { hash, salt } = hashPin(params.pin);
  return prisma.$transaction(async (tx) => {
    const existing = await tx.staff.findUnique({ where: { name: params.name } });
    if (existing) throw new ApiError("CONFLICT", "A staff member with this name already exists.", 409);

    const staff = await tx.staff.create({
      data: { name: params.name, pinHash: hash, pinSalt: salt, role: params.role },
    });
    await writeAuditLog(tx, {
      entityType: "STAFF",
      entityId: staff.id,
      action: "STAFF_CREATED",
      userId: actorUserId,
      newValue: { name: staff.name, role: staff.role, status: staff.status },
    });
    return { id: staff.id, name: staff.name, role: staff.role, status: staff.status };
  });
}

export async function updateStaff(
  id: string,
  params: { role?: StaffRole; status?: StaffStatus; newPin?: string },
  actorUserId: string
) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.staff.findUnique({ where: { id } });
    if (!before) throw new ApiError("NOT_FOUND", "Staff member not found.", 404);

    const pinFields = params.newPin ? hashPin(params.newPin) : null;
    const after = await tx.staff.update({
      where: { id },
      data: {
        role: params.role,
        status: params.status,
        pinHash: pinFields?.hash,
        pinSalt: pinFields?.salt,
      },
    });
    await writeAuditLog(tx, {
      entityType: "STAFF",
      entityId: id,
      action: "STAFF_UPDATED",
      userId: actorUserId,
      previousValue: { role: before.role, status: before.status },
      newValue: { role: after.role, status: after.status, pinReset: Boolean(params.newPin) },
    });
    return { id: after.id, name: after.name, role: after.role, status: after.status };
  });
}
