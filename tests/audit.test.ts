import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { resetDb, createEntity } from "./helpers/db";
import { writeAuditLog } from "@/lib/services/audit";

describe("audit_log immutability", () => {
  beforeEach(resetDb);

  it("writeAuditLog creates a row", async () => {
    const entity = await createEntity();
    await writeAuditLog(prisma, { entityType: "ENTITY", entityId: entity.id, action: "ENTITY_CREATED", userId: "tester", newValue: entity });
    const rows = await prisma.auditLog.findMany({ where: { entityId: entity.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].action).toBe("ENTITY_CREATED");
  });

  it("the database rejects UPDATE on audit_log (append-only trigger)", async () => {
    const entity = await createEntity();
    await writeAuditLog(prisma, { entityType: "ENTITY", entityId: entity.id, action: "ENTITY_CREATED", userId: "tester" });
    const [row] = await prisma.auditLog.findMany({ where: { entityId: entity.id } });

    await expect(prisma.$executeRawUnsafe(`UPDATE audit_log SET action = 'HACKED' WHERE id = '${row.id}'`)).rejects.toThrow();
  });

  it("the database rejects DELETE on audit_log (append-only trigger)", async () => {
    const entity = await createEntity();
    await writeAuditLog(prisma, { entityType: "ENTITY", entityId: entity.id, action: "ENTITY_CREATED", userId: "tester" });
    const [row] = await prisma.auditLog.findMany({ where: { entityId: entity.id } });

    await expect(prisma.$executeRawUnsafe(`DELETE FROM audit_log WHERE id = '${row.id}'`)).rejects.toThrow();
  });
});
