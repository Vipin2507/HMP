import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";
import type { DayReconciliation } from "@/lib/ledger";

export type ShareSlip = {
  name: string;
  figures: DayReconciliation;
};

export function buildDaySummary(input: {
  dateLabel: string;
  slips: ShareSlip[];
  combined: DayReconciliation;
  combinedTitle: string;
}): string {
  const lines = [`${strings.hotelName} · ${input.dateLabel}`];

  for (const slip of [...input.slips, { name: input.combinedTitle, figures: input.combined }]) {
    lines.push("");
    lines.push(slip.name);
    lines.push(`${strings.slip.opening}: ${formatPaise(slip.figures.openingPaise)}`);
    lines.push(
      `${strings.slip.cashIncome}: ${formatPaise(slip.figures.cashIncomePaise)}`,
    );
    lines.push(
      `${strings.slip.fromOwner}: ${formatPaise(slip.figures.cashFromOwnerPaise)}`,
    );
    lines.push(
      `${strings.slip.expense}: ${formatPaise(slip.figures.cashExpensePaise)}`,
    );
    lines.push(
      `${strings.slip.toOwner}: ${formatPaise(slip.figures.cashToOwnerPaise)}`,
    );
    lines.push(
      `${strings.slip.expected}: ${formatPaise(slip.figures.expectedPaise)}`,
    );
    lines.push(
      `${strings.slip.counted}: ${
        slip.figures.countedPaise === null
          ? strings.slip.missingCount
          : formatPaise(slip.figures.countedPaise)
      }`,
    );
    lines.push(
      `${strings.slip.difference}: ${
        slip.figures.differencePaise === null
          ? strings.slip.none
          : formatPaise(slip.figures.differencePaise)
      }`,
    );
    lines.push(`${strings.slip.online}: ${formatPaise(slip.figures.onlinePaise)}`);
    lines.push(`${strings.slip.pending}: ${formatPaise(slip.figures.pendingPaise)}`);
  }

  return lines.join("\n");
}
