import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPin } from "../lib/auth/password";
import { users } from "../lib/db/schema";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const pin = process.env.SEED_OWNER_PIN;
  const name = process.env.SEED_OWNER_NAME;
  if (!pin || !/^\d{6}$/.test(pin) || !name) {
    throw new Error("SEED_OWNER_NAME and a 6-digit SEED_OWNER_PIN are required");
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required");
  }

  const client = postgres(url, {
    max: 1,
    prepare: false,
    ssl: url.includes("neon.tech") ? "require" : undefined,
  });
  const db = drizzle({ client });
  const owners = await db
    .select({
      id: users.id,
      sessionVersion: users.sessionVersion,
    })
    .from(users)
    .where(eq(users.role, "owner"));

  if (owners.length === 0) {
    await db.insert(users).values({
      name,
      role: "owner",
      pinHash: await hashPin(pin),
      isActive: true,
    });
    console.log("Owner account created.");
  } else {
    await db
      .update(users)
      .set({
        name,
        pinHash: await hashPin(pin),
        isActive: true,
        failedAttempts: 0,
        lockedUntil: null,
        sessionVersion: owners[0].sessionVersion + 1,
      })
      .where(eq(users.id, owners[0].id));
    console.log("Owner PIN updated.");
  }

  await client.end();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Owner PIN update failed";
  console.error(message);
  process.exit(1);
});
