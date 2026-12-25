import type { UserRole } from "@/lib/db/schema";

export const EMPLOYEE_PIN_LENGTH = 4;
export const OWNER_PIN_LENGTH = 6;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const IP_MAX_FAILURES = 20;
export const IP_WINDOW_MINUTES = 15;

export function pinLengthForRole(role: UserRole): 4 | 6 {
  return role === "owner" ? OWNER_PIN_LENGTH : EMPLOYEE_PIN_LENGTH;
}

export function isValidPinForRole(pin: string, role: UserRole): boolean {
  const length = pinLengthForRole(role);
  return new RegExp(`^\\d{${length}}$`).test(pin);
}

export function isAccountLocked(
  lockedUntil: Date | null,
  now: Date = new Date(),
): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}

export function nextFailureState(
  failedAttempts: number,
  now: Date = new Date(),
): { failedAttempts: number; lockedUntil: Date | null } {
  const nextAttempts = failedAttempts + 1;
  if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
    return {
      failedAttempts: nextAttempts,
      lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60 * 1000),
    };
  }
  return { failedAttempts: nextAttempts, lockedUntil: null };
}

export function isIpThrottled(recentFailureCount: number): boolean {
  return recentFailureCount >= IP_MAX_FAILURES;
}
