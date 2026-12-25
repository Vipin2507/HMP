"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getRequestIp } from "@/lib/auth/ip";
import { verifyPin } from "@/lib/auth/password";
import {
  IP_WINDOW_MINUTES,
  isAccountLocked,
  isIpThrottled,
  isValidPinForRole,
  nextFailureState,
} from "@/lib/auth/pin";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { loginAttempts, users } from "@/lib/db/schema";
import { strings } from "@/lib/strings";

const loginSchema = z.object({
  userId: z.string().uuid(),
  pin: z.string().regex(/^\d{4}(\d{2})?$/),
});

export type LoginResult =
  | { ok: true }
  | { ok: false; error: string };

export async function login(input: {
  userId: string;
  pin: string;
}): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.validation.pinLength };
  }

  const db = getDb();
  const ip = await getRequestIp();
  const windowStart = new Date(Date.now() - IP_WINDOW_MINUTES * 60 * 1000);

  const [{ failureCount }] = await db
    .select({
      failureCount: sql<number>`count(*)::int`,
    })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ip, ip),
        eq(loginAttempts.success, false),
        gte(loginAttempts.createdAt, windowStart),
      ),
    );

  if (isIpThrottled(failureCount ?? 0)) {
    return { ok: false, error: strings.login.throttled };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1);

  if (!user || !user.isActive) {
    await db.insert(loginAttempts).values({
      ip,
      userId: user?.id,
      success: false,
    });
    return { ok: false, error: strings.login.wrongPin };
  }

  if (isAccountLocked(user.lockedUntil)) {
    await db.insert(loginAttempts).values({
      ip,
      userId: user.id,
      success: false,
    });
    return { ok: false, error: strings.login.locked };
  }

  if (user.lockedUntil && !isAccountLocked(user.lockedUntil)) {
    await db
      .update(users)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
    user.failedAttempts = 0;
    user.lockedUntil = null;
  }

  if (!isValidPinForRole(parsed.data.pin, user.role)) {
    return { ok: false, error: strings.validation.pinLength };
  }

  const pinOk = await verifyPin(parsed.data.pin, user.pinHash);

  if (!pinOk) {
    const failure = nextFailureState(user.failedAttempts);
    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          failedAttempts: failure.failedAttempts,
          lockedUntil: failure.lockedUntil,
        })
        .where(eq(users.id, user.id));
      await tx.insert(loginAttempts).values({
        ip,
        userId: user.id,
        success: false,
      });
    });
    return {
      ok: false,
      error: failure.lockedUntil ? strings.login.locked : strings.login.wrongPin,
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(eq(users.id, user.id));
    await tx.insert(loginAttempts).values({
      ip,
      userId: user.id,
      success: true,
    });
  });

  const token = await signSession({
    sub: user.id,
    role: user.role,
    sessionVersion: user.sessionVersion,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions(user.role));

  redirect(user.role === "owner" ? "/owner" : "/entry");
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions("employee"),
    maxAge: 0,
  });
  redirect("/login");
}
