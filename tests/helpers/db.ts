import { prisma } from "@/lib/prisma";

export async function resetDb() {
  await prisma.$executeRawUnsafe(`TRUNCATE audit_log, evidence, relationship, entity, staff CASCADE;`);
}

export async function createEntity(overrides: Partial<{ entityType: string; displayName: string }> = {}) {
  return prisma.entity.create({
    data: {
      entityType: overrides.entityType ?? "PERSON",
      displayName: overrides.displayName ?? `Test Entity ${Math.random().toString(36).slice(2, 8)}`,
      createdBy: "test-runner",
    },
  });
}
