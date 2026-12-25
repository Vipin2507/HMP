import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users, type UserRole } from "@/lib/db/schema";

export type LoginUser = {
  id: string;
  name: string;
  role: UserRole;
};

export async function listActiveLoginUsers(): Promise<LoginUser[]> {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .where(eq(users.isActive, true))
    .orderBy(asc(users.role), asc(users.name));
}
