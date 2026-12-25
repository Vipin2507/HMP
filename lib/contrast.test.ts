import { describe, expect, it } from "vitest";
import { contrastRatio, WCAG_AA_NORMAL } from "@/lib/contrast";
import { tokens } from "@/lib/tokens";

function expectAa(foreground: string, background: string) {
  expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(
    WCAG_AA_NORMAL,
  );
}

describe("token contrast", () => {
  it("meets WCAG AA for light theme text pairs", () => {
    const t = tokens.light;
    expectAa(t.text, t.background);
    expectAa(t.text, t.surface);
    expectAa(t.mutedText, t.background);
    expectAa(t.mutedText, t.surface);
    expectAa(t.onFill, t.brand);
    expectAa(t.onFill, t.incomeFill);
    expectAa(t.onFill, t.expenseFill);
    expectAa(t.onFill, t.fromOwnerFill);
    expectAa(t.onFill, t.toOwnerFill);
    expectAa(t.incomeText, t.surface);
    expectAa(t.expenseText, t.surface);
    expectAa(t.fromOwnerText, t.surface);
    expectAa(t.toOwnerText, t.surface);
  });

  it("meets WCAG AA for dark theme text pairs", () => {
    const t = tokens.dark;
    expectAa(t.text, t.background);
    expectAa(t.text, t.surface);
    expectAa(t.mutedText, t.background);
    expectAa(t.mutedText, t.surface);
    expectAa(t.onFill, t.brand);
    expectAa(t.onFill, t.incomeFill);
    expectAa(t.incomeText, t.background);
    expectAa(t.incomeText, t.surface);
    expectAa(t.expenseText, t.background);
    expectAa(t.expenseText, t.surface);
    expectAa(t.fromOwnerText, t.background);
    expectAa(t.fromOwnerText, t.surface);
    expectAa(t.toOwnerText, t.background);
    expectAa(t.toOwnerText, t.surface);
  });
});
