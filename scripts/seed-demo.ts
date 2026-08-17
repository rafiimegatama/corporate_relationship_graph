// Seeds demo data through the real service layer (not raw SQL) so audit
// trail and DB constraints are exercised exactly as they would be from the
// UI — same reasoning as notary_accounting's seed script. Also creates the
// first ADMIN staff account, without which a fresh deployment has no way
// to log in at all.
import { prisma } from "../src/lib/prisma";
import { createStaff } from "../src/lib/services/staff";
import { createEntity } from "../src/lib/services/entity";
import { createRelationship, verifyRelationship } from "../src/lib/services/relationship";
import { addEvidence, verifyEvidence } from "../src/lib/services/evidence";

async function main() {
  const existingAdmin = await prisma.staff.findFirst({ where: { role: "ADMIN" } });
  if (!existingAdmin) {
    await createStaff({ name: "Admin", pin: "1234", role: "ADMIN" }, "seed-script");
    console.log("Created Admin staff (PIN 1234) — change this before real use.");
  }

  const existingDemo = await prisma.entity.findFirst({ where: { displayName: "Jane Doe" } });
  if (existingDemo) {
    console.log("Demo entities already present, skipping.");
    return;
  }

  const actor = "seed-script";

  const jane = await createEntity({ entityType: "PERSON", displayName: "Jane Doe" }, actor);
  const john = await createEntity({ entityType: "PERSON", displayName: "John Doe" }, actor);
  const xyz = await createEntity({ entityType: "COMPANY", displayName: "PT XYZ", legalName: "PT XYZ Persada" }, actor);
  const abc = await createEntity({ entityType: "COMPANY", displayName: "PT ABC", legalName: "PT ABC Sejahtera" }, actor);
  const def = await createEntity({ entityType: "COMPANY", displayName: "PT DEF", legalName: "PT DEF Mandiri" }, actor);

  async function verifiedShareholder(sourceId: string, targetId: string, percentage: number, effectiveFrom: string) {
    const rel = await createRelationship(
      { sourceEntityId: sourceId, targetEntityId: targetId, relationshipType: "SHAREHOLDER_OF", ownershipPercentage: percentage, effectiveFrom: new Date(effectiveFrom) },
      actor
    );
    const evidence = await addEvidence(rel!.id, { documentReference: "Akta Pendirian (demo)", documentType: "Akta", documentDate: new Date(effectiveFrom) }, actor);
    await verifyEvidence(evidence.id, actor);
    await verifyRelationship(rel!.id, actor);
  }

  // Jane -- OWNS 100% --> PT XYZ -- OWNS 80% --> PT ABC (spec worked example)
  await verifiedShareholder(jane.id, xyz.id, 100, "2023-01-15");
  await verifiedShareholder(xyz.id, abc.id, 80, "2023-06-01");

  // PT ABC's other relationships: director + shareholder of PT DEF
  const directorRel = await createRelationship(
    { sourceEntityId: john.id, targetEntityId: abc.id, relationshipType: "DIRECTOR_OF", effectiveFrom: new Date("2023-01-15") },
    actor
  );
  const directorEvidence = await addEvidence(directorRel!.id, { documentReference: "Akta Pendirian (demo)", documentType: "Akta" }, actor);
  await verifyEvidence(directorEvidence.id, actor);
  await verifyRelationship(directorRel!.id, actor);

  await verifiedShareholder(abc.id, def.id, 80, "2024-02-01");

  // One UNVERIFIED relationship left in the queue on purpose, so the
  // Verification page and dashboard's "Unverified" card have something to
  // show on a fresh seed.
  await createRelationship(
    { sourceEntityId: john.id, targetEntityId: def.id, relationshipType: "COMMISSIONER_OF", effectiveFrom: new Date("2024-03-01") },
    actor
  );

  console.log("Seeded demo entities and relationships.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
