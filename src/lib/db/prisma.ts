import { PrismaClient } from "@prisma/client";

declare global {
  var __quizPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__quizPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__quizPrisma = prisma;
}
