import { describe, expect, it } from "vitest";
import {
  formatPaise,
  parseRupeeInput,
  paiseToRupeeInput,
} from "@/lib/money";

describe("formatPaise", () => {
  it("formats whole rupees with Indian grouping", () => {
    expect(formatPaise(12345600)).toBe("₹1,23,456");
  });

  it("keeps paise when the amount is not a whole rupee", () => {
    expect(formatPaise(5050)).toBe("₹50.50");
  });

  it("rejects fractional paise", () => {
    expect(() => formatPaise(10.5)).toThrow(/integer/);
  });
});

describe("parseRupeeInput", () => {
  it("parses grouped rupees into integer paise", () => {
    expect(parseRupeeInput("1,23,456")).toEqual({
      paise: 12345600,
      display: "1,23,456",
    });
  });

  it("keeps a trailing decimal while typing", () => {
    expect(parseRupeeInput("12.")).toEqual({
      paise: 1200,
      display: "12.",
    });
  });

  it("rejects more than two decimal places", () => {
    expect(parseRupeeInput("10.123")).toBeNull();
  });
});

describe("paiseToRupeeInput", () => {
  it("round-trips a stored amount", () => {
    expect(paiseToRupeeInput(12345600)).toBe("1,23,456");
  });
});
