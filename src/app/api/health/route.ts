import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Unauthenticated on purpose (bypasses session entirely) so Docker's
// healthcheck can probe it. Confirms both "process is up" AND "can reach
// the DB" — a plain container-running check would miss a DB-connectivity
// failure while the process still looks healthy.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ status: "error", timestamp: new Date().toISOString() }, { status: 503 });
  }
}
