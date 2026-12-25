import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPin } from "../lib/auth/password";
import { validateEnv } from "../lib/env";
import { categories, users } from "../lib/db/schema";

config({ path: [".env.local", ".env"], quiet: true });

const CATEGORY_SEED = [
  { type: "income" as const, label: "कमरे का किराया", sortOrder: 1 },
  { type: "income" as const, label: "शादी बुकिंग", sortOrder: 2 },
  { type: "income" as const, label: "अन्य आवक", sortOrder: 3 },
  { type: "expense" as const, label: "किराना", sortOrder: 1 },
  { type: "expense" as const, label: "रखरखाव", sortOrder: 2 },
  { type: "expense" as const, label: "बिजली", sortOrder: 3 },
  { type: "expense" as const, label: "वेतन/एडवांस", sortOrder: 4 },
  { type: "expense" as const, label: "अन्य खर्च", sortOrder: 5 },
];

async function main() {
  const env = validateEnv();
  if (!env.SEED_OWNER_NAME || !env.SEED_OWNER_PIN) {
    throw new Error("SEED_OWNER_NAME and SEED_OWNER_PIN are required");
  }

  const client = postgres(env.DATABASE_URL, { max: 1, prepare: false });
  const db = drizzle({ client });

  const existingCategories = await db.select({ id: categories.id }).from(categories);
  if (existingCategories.length === 0) {
    await db.insert(categories).values(CATEGORY_SEED);
  }

  const owners = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "owner"));

  if (owners.length === 0) {
    const pinHash = await hashPin(env.SEED_OWNER_PIN);
    await db.insert(users).values({
      name: env.SEED_OWNER_NAME,
      role: "owner",
      pinHash,
      isActive: true,
      initialFloatPaise: 0,
    });
    console.log("Owner account created.");
  } else {
    console.log("Owner account already exists. Categories checked.");
  }

  await client.end();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Seed failed";
  console.error(message);
  process.exit(1);
});
