import { PrismaClient } from "@prisma/client";

// Dev-mode singleton — avoids exhausting DB connections when Next.js
// hot-reload would otherwise construct a new PrismaClient per reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
