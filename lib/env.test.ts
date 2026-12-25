import { describe, expect, it } from "vitest";
import { validateEnv } from "@/lib/env";

describe("validateEnv", () => {
  it("accepts a complete configuration", () => {
    const env = validateEnv({
      DATABASE_URL: "postgresql://localhost/hmp",
      SESSION_SECRET: "12345678901234567890123456789012",
    });
    expect(env.DATABASE_URL).toContain("postgresql://");
  });

  it("rejects a short session secret", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: "postgresql://localhost/hmp",
        SESSION_SECRET: "too-short",
      }),
    ).toThrow(/SESSION_SECRET/);
  });

  it("rejects a localhost database on Vercel", () => {
    expect(() =>
      validateEnv({
        VERCEL: "1",
        DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54329/maruti_palace",
        SESSION_SECRET: "12345678901234567890123456789012",
      }),
    ).toThrow(/hosted Postgres/);
  });
});
