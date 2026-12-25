import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@/lib/db/schema";

export const SESSION_COOKIE = "mp_session";
export const EMPLOYEE_SESSION_SECONDS = 30 * 24 * 60 * 60;
export const OWNER_SESSION_SECONDS = 12 * 60 * 60;

export type SessionPayload = {
  sub: string;
  role: UserRole;
  sessionVersion: number;
};

function getSecretKey(secret = process.env.SESSION_SECRET): Uint8Array {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export function sessionMaxAge(role: UserRole): number {
  return role === "owner" ? OWNER_SESSION_SECONDS : EMPLOYEE_SESSION_SECONDS;
}

export async function signSession(
  payload: SessionPayload,
  secret = process.env.SESSION_SECRET,
): Promise<string> {
  return new SignJWT({
    role: payload.role,
    sessionVersion: payload.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${sessionMaxAge(payload.role)}s`)
    .sign(getSecretKey(secret));
}

export async function verifySession(
  token: string,
  secret = process.env.SESSION_SECRET,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secret), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      (payload.role !== "owner" && payload.role !== "employee") ||
      typeof payload.sessionVersion !== "number"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: payload.role,
      sessionVersion: payload.sessionVersion,
    };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(role: UserRole) {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: sessionMaxAge(role),
  };
}
