import { describe, expect, it } from "vitest";
import {
  EMPLOYEE_SESSION_SECONDS,
  OWNER_SESSION_SECONDS,
  sessionMaxAge,
  signSession,
  verifySession,
} from "@/lib/auth/session";

const secret = "test-session-secret-with-32-chars!";

describe("session tokens", () => {
  it("round-trips a signed payload without a PIN", async () => {
    const token = await signSession(
      { sub: "user-1", role: "employee", sessionVersion: 3 },
      secret,
    );
    const payload = await verifySession(token, secret);
    expect(payload).toEqual({
      sub: "user-1",
      role: "employee",
      sessionVersion: 3,
    });
    expect(token.includes("1234")).toBe(false);
  });

  it("rejects a token signed with another secret", async () => {
    const token = await signSession(
      { sub: "user-1", role: "owner", sessionVersion: 1 },
      secret,
    );
    expect(await verifySession(token, "another-session-secret-32-chars!!")).toBe(
      null,
    );
  });

  it("keeps owner sessions shorter than employee sessions", () => {
    expect(sessionMaxAge("owner")).toBe(OWNER_SESSION_SECONDS);
    expect(sessionMaxAge("employee")).toBe(EMPLOYEE_SESSION_SECONDS);
    expect(OWNER_SESSION_SECONDS).toBe(12 * 60 * 60);
    expect(EMPLOYEE_SESSION_SECONDS).toBe(30 * 24 * 60 * 60);
  });
});
