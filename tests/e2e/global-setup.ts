import { execSync } from "child_process";
import { readFileSync } from "fs";
import path from "path";

// Resets and reseeds the dev database before the E2E run so login has a
// known Admin (PIN 1234) and the graph/ownership screens have the seeded
// Jane -> PT XYZ -> PT ABC structure to render. Uses the same real service
// layer seed as everything else (scripts/seed-demo.ts), not a fixture.
function readEnv(key: string): string {
  const envPath = path.resolve(process.cwd(), ".env");
  const line = readFileSync(envPath, "utf8")
    .split("\n")
    .find((l) => l.trim().startsWith(`${key}=`));
  if (!line) throw new Error(`${key} not found in .env`);
  return line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "");
}

export default async function globalSetup() {
  const url = readEnv("DATABASE_URL");
  const psqlUrl = url.split("?")[0];
  execSync(`psql "${psqlUrl}" -c "TRUNCATE audit_log, evidence, relationship, entity, staff CASCADE;"`, { stdio: "inherit" });
  // Pass DATABASE_URL explicitly into the child so the seed never depends on
  // Prisma's implicit .env loading behaviour.
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "inherit", env: { ...process.env, DATABASE_URL: url } });
}
