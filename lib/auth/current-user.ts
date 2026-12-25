import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { forbidden, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { users, type UserRole } from "@/lib/db/schema";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";

export type SessionUser = {
  id: string;
  name: string;
  role: UserRole;
  sessionVersion: number;
  initialFloatPaise: number;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const session = await verifySession(token);
  if (!session) {
    return null;
  }

  const db = getDb();
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      sessionVersion: users.sessionVersion,
      initialFloatPaise: users.initialFloatPaise,
    })
    .from(users)
    .where(eq(users.id, session.sub))
    .limit(1);

  if (!user || !user.isActive || user.sessionVersion !== session.sessionVersion) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    sessionVersion: user.sessionVersion,
    initialFloatPaise: user.initialFloatPaise,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "owner") {
    forbidden();
  }
  return user;
}
