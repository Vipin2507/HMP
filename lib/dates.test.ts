import { describe, expect, it } from "vitest";
import { shiftIsoDate, todayBusinessDate } from "@/lib/dates";

describe("todayBusinessDate", () => {
  it("uses Asia/Kolkata so 12:30 AM IST is still that calendar day", () => {
    const instant = new Date("2026-04-01T19:00:00.000Z"); // 00:30 IST on 2 April
    expect(todayBusinessDate(instant)).toBe("2026-04-02");
  });

  it("does not use the UTC date around Indian midnight", () => {
    const instant = new Date("2026-04-01T18:30:00.000Z"); // 00:00 IST on 2 April
    expect(todayBusinessDate(instant)).toBe("2026-04-02");
  });
});

describe("shiftIsoDate", () => {
  it("moves across month boundaries", () => {
    expect(shiftIsoDate("2026-03-31", 1)).toBe("2026-04-01");
    expect(shiftIsoDate("2026-04-01", -1)).toBe("2026-03-31");
  });
});
