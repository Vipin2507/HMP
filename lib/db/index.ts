import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/lib/db/schema";

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required");
  }
  const needsSsl =
    url.includes("neon.tech") ||
    url.includes("sslmode=require") ||
    Boolean(process.env.VERCEL);

  return postgres(url, {
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: needsSsl ? "require" : undefined,
  });
}

export function getDb() {
  if (!globalForDb.postgresClient) {
    globalForDb.postgresClient = createClient();
  }
  return drizzle({ client: globalForDb.postgresClient, schema });
}

export type Database = ReturnType<typeof getDb>;
