import { PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaMariaDb(databaseUrl);

declare global {
  // Reuse the same client in dev to avoid exhausting DB connections on HMR reloads.
  var __db: PrismaClient | undefined;
}

export const db = globalThis.__db ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalThis.__db = db;
}