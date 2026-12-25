import { describe, expect, it } from "vitest";
import {
  isAccountLocked,
  isIpThrottled,
  isValidPinForRole,
  nextFailureState,
  pinLengthForRole,
} from "@/lib/auth/pin";

describe("PIN rules", () => {
  it("uses 4 digits for employees and 6 for owners", () => {
    expect(pinLengthForRole("employee")).toBe(4);
    expect(pinLengthForRole("owner")).toBe(6);
    expect(isValidPinForRole("1234", "employee")).toBe(true);
    expect(isValidPinForRole("123456", "owner")).toBe(true);
    expect(isValidPinForRole("123456", "employee")).toBe(false);
    expect(isValidPinForRole("1234", "owner")).toBe(false);
  });
});

describe("lockout", () => {
  it("locks the account on the fifth failure", () => {
    const now = new Date("2026-04-02T00:00:00.000Z");
    const fourth = nextFailureState(3, now);
    expect(fourth.lockedUntil).toBeNull();
    const fifth = nextFailureState(4, now);
    expect(fifth.failedAttempts).toBe(5);
    expect(fifth.lockedUntil?.toISOString()).toBe("2026-04-02T00:15:00.000Z");
    expect(isAccountLocked(fifth.lockedUntil, now)).toBe(true);
  });

  it("throttles an IP after 20 failures", () => {
    expect(isIpThrottled(19)).toBe(false);
    expect(isIpThrottled(20)).toBe(true);
  });
});
