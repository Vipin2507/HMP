import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { verifyPin } from "../lib/auth/password";
import { users } from "../lib/db/schema";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const pin = process.env.SEED_OWNER_PIN;
  if (!pin) {
    throw new Error("SEED_OWNER_PIN is required");
  }
  const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  const db = drizzle({ client });
  const [owner] = await db
    .select({
      name: users.name,
      pinHash: users.pinHash,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.role, "owner"))
    .limit(1);
  if (!owner) {
    throw new Error("Owner account is missing");
  }
  const matches = await verifyPin(pin, owner.pinHash);
  console.log(
    JSON.stringify({
      name: owner.name,
      active: owner.isActive,
      pinMatches: matches,
    }),
  );
  await client.end();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
