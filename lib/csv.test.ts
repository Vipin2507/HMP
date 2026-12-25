import { describe, expect, it } from "vitest";
import { escapeCsvCell, paiseToCsvRupees, toCsv } from "@/lib/csv";

describe("csv", () => {
  it("prefixes formula-like cells", () => {
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell("-2")).toBe("'-2");
    expect(escapeCsvCell("@sum")).toBe("'@sum");
  });

  it("writes a UTF-8 BOM and Hindi text", () => {
    const csv = toCsv([
      ["नाम", "रकम"],
      ["राजू", paiseToCsvRupees(132000)],
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("राजू");
    expect(csv).toContain("1320.00");
  });
});
