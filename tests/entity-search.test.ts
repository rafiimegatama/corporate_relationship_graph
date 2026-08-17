import { describe, it, expect, beforeEach } from "vitest";
import { resetDb, createEntity } from "./helpers/db";
import { searchEntities } from "@/lib/services/entity";

// P0 Step 21 SEARCH acceptance criteria: exact match, partial match,
// case-insensitive, no result, invalid/empty search — all against a real
// database, not mocked.
describe("entity search (P0)", () => {
  beforeEach(resetDb);

  it("exact name match", async () => {
    await createEntity({ entityType: "COMPANY", displayName: "PT ABC Indonesia" });
    const result = await searchEntities({ search: "PT ABC Indonesia" });
    expect(result.items.map((e) => e.displayName)).toContain("PT ABC Indonesia");
  });

  it("partial name match", async () => {
    await createEntity({ entityType: "COMPANY", displayName: "PT ABC Indonesia" });
    const result = await searchEntities({ search: "ABC" });
    expect(result.items.map((e) => e.displayName)).toContain("PT ABC Indonesia");
  });

  it("case-insensitive match", async () => {
    await createEntity({ entityType: "PERSON", displayName: "Budi Santoso" });
    const lower = await searchEntities({ search: "budi santoso" });
    const upper = await searchEntities({ search: "BUDI SANTOSO" });
    expect(lower.items.map((e) => e.displayName)).toContain("Budi Santoso");
    expect(upper.items.map((e) => e.displayName)).toContain("Budi Santoso");
  });

  it("matches on identityNumber as well as name", async () => {
    const entity = await createEntity({ entityType: "COMPANY", displayName: "PT Contoh" });
    await import("@/lib/prisma").then(({ prisma }) => prisma.entity.update({ where: { id: entity.id }, data: { identityNumber: "AHU-0012345.AH.01.01.TAHUN2024" } }));
    const result = await searchEntities({ search: "AHU-0012345" });
    expect(result.items.map((e) => e.id)).toContain(entity.id);
  });

  it("no result for a name that does not exist", async () => {
    await createEntity({ entityType: "COMPANY", displayName: "PT ABC Indonesia" });
    const result = await searchEntities({ search: "Nama Yang Sama Sekali Tidak Ada" });
    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it("empty search returns all entities (no filter applied)", async () => {
    await createEntity({ displayName: "Entity One" });
    await createEntity({ displayName: "Entity Two" });
    const result = await searchEntities({ search: "" });
    expect(result.total).toBeGreaterThanOrEqual(2);
  });

  it("filters by entityType", async () => {
    await createEntity({ entityType: "PERSON", displayName: "Person Filter Test" });
    await createEntity({ entityType: "COMPANY", displayName: "Company Filter Test" });
    const result = await searchEntities({ entityType: "COMPANY" });
    expect(result.items.every((e) => e.entityType === "COMPANY")).toBe(true);
  });

  it("includes a relationshipCount field for each result", async () => {
    await createEntity({ displayName: "Count Field Test" });
    const result = await searchEntities({ search: "Count Field Test" });
    expect(result.items[0]).toHaveProperty("relationshipCount");
    expect(result.items[0].relationshipCount).toBe(0);
  });
});
