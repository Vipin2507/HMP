import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { dayLocks } from "@/lib/db/schema";

export async function isDayLocked(businessDate: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ businessDate: dayLocks.businessDate })
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, businessDate))
    .limit(1);
  return Boolean(row);
}
