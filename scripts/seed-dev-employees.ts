import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPin } from "../lib/auth/password";
import { users } from "../lib/db/schema";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const firstName = process.env.SEED_EMPLOYEE_ONE_NAME;
  const firstPin = process.env.SEED_EMPLOYEE_ONE_PIN;
  const secondName = process.env.SEED_EMPLOYEE_TWO_NAME;
  const secondPin = process.env.SEED_EMPLOYEE_TWO_PIN;

  if (!firstName || !firstPin || !secondName || !secondPin) {
    throw new Error("Development employee seed variables are missing");
  }
  if (!/^\d{4}$/.test(firstPin) || !/^\d{4}$/.test(secondPin)) {
    throw new Error("Employee PINs must be 4 digits");
  }

  const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
  const db = drizzle({ client });
  const existing = await db.select({ role: users.role }).from(users);
  if (existing.some((row) => row.role === "employee")) {
    console.log("Employees already exist.");
    await client.end();
    return;
  }

  await db.insert(users).values([
    {
      name: firstName,
      role: "employee",
      pinHash: await hashPin(firstPin),
      isActive: true,
    },
    {
      name: secondName,
      role: "employee",
      pinHash: await hashPin(secondPin),
      isActive: true,
    },
  ]);
  console.log("Development employees created.");
  await client.end();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed");
  process.exit(1);
});
