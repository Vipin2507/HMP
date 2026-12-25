import type { EntryType, PaymentMode } from "@/lib/entry";

export type LedgerEntry = {
  id: string;
  businessDate: string;
  type: EntryType;
  amountPaise: number;
  mode: PaymentMode;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  settledDate: string | null;
  settledMode: PaymentMode | null;
  settledBy: string | null;
};

export type LedgerCount = {
  userId: string;
  businessDate: string;
  countedPaise: number | null;
  openingOverridePaise: number | null;
  countedAt: Date;
};

export type DayTotals = {
  cashIncomePaise: number;
  cashExpensePaise: number;
  cashFromOwnerPaise: number;
  cashToOwnerPaise: number;
  onlinePaise: number;
  pendingPaise: number;
};

export type DayReconciliation = DayTotals & {
  openingPaise: number;
  expectedPaise: number;
  countedPaise: number | null;
  differencePaise: number | null;
  staleCount: boolean;
};

type CashPosting = {
  userId: string;
  date: string;
  type: EntryType;
  amountPaise: number;
  channel: "cash" | "online";
};

function isActive(entry: LedgerEntry): boolean {
  return entry.deletedAt === null;
}

export function cashSign(type: EntryType): 1 | -1 {
  return type === "income" || type === "from_owner" ? 1 : -1;
}

export function postEntry(entry: LedgerEntry): CashPosting[] {
  if (!isActive(entry)) {
    return [];
  }

  if (entry.mode === "pending") {
    if (!entry.settledDate || !entry.settledMode || !entry.settledBy) {
      return [];
    }
    if (entry.settledMode === "pending") {
      return [];
    }
    return [
      {
        userId: entry.settledBy,
        date: entry.settledDate,
        type: entry.type,
        amountPaise: entry.amountPaise,
        channel: entry.settledMode,
      },
    ];
  }

  return [
    {
      userId: entry.createdBy,
      date: entry.businessDate,
      type: entry.type,
      amountPaise: entry.amountPaise,
      channel: entry.mode,
    },
  ];
}

export function cashDeltaPaise(posting: CashPosting): number {
  if (posting.channel !== "cash") {
    return 0;
  }
  return cashSign(posting.type) * posting.amountPaise;
}

export function emptyTotals(): DayTotals {
  return {
    cashIncomePaise: 0,
    cashExpensePaise: 0,
    cashFromOwnerPaise: 0,
    cashToOwnerPaise: 0,
    onlinePaise: 0,
    pendingPaise: 0,
  };
}

export function summarizeDay(
  entries: LedgerEntry[],
  userId: string,
  date: string,
): DayTotals {
  const totals = emptyTotals();

  for (const entry of entries) {
    if (!isActive(entry)) {
      continue;
    }

    if (
      entry.mode === "pending" &&
      entry.createdBy === userId &&
      entry.businessDate === date &&
      !entry.settledDate
    ) {
      totals.pendingPaise += entry.amountPaise;
    }

    for (const posting of postEntry(entry)) {
      if (posting.userId !== userId || posting.date !== date) {
        continue;
      }
      if (posting.channel === "online") {
        totals.onlinePaise += posting.amountPaise;
        continue;
      }
      if (posting.type === "income") {
        totals.cashIncomePaise += posting.amountPaise;
      } else if (posting.type === "expense") {
        totals.cashExpensePaise += posting.amountPaise;
      } else if (posting.type === "from_owner") {
        totals.cashFromOwnerPaise += posting.amountPaise;
      } else {
        totals.cashToOwnerPaise += posting.amountPaise;
      }
    }
  }

  return totals;
}

export function netCashMovementPaise(
  entries: LedgerEntry[],
  userId: string,
  date: string,
): number {
  return postEntryDates(entries, userId, date).reduce(
    (sum, posting) => sum + cashDeltaPaise(posting),
    0,
  );
}

function postEntryDates(
  entries: LedgerEntry[],
  userId: string,
  date: string,
): CashPosting[] {
  return entries.flatMap((entry) =>
    postEntry(entry).filter(
      (posting) => posting.userId === userId && posting.date === date,
    ),
  );
}

export function latestCountBefore(
  counts: LedgerCount[],
  userId: string,
  date: string,
): LedgerCount | null {
  return (
    counts
      .filter((count) => count.userId === userId && count.businessDate < date)
      .sort((a, b) => b.businessDate.localeCompare(a.businessDate))[0] ?? null
  );
}

export function computeOpeningPaise(input: {
  userId: string;
  date: string;
  initialFloatPaise: number;
  entries: LedgerEntry[];
  counts: LedgerCount[];
  openingOverridePaise?: number | null;
}): number {
  if (
    input.openingOverridePaise !== undefined &&
    input.openingOverridePaise !== null
  ) {
    return input.openingOverridePaise;
  }

  const previous = latestCountBefore(
    input.counts.filter((count) => count.countedPaise !== null),
    input.userId,
    input.date,
  );
  const dates = uniqueDates(input.entries, input.counts, input.userId);

  if (previous) {
    const movement = dates
      .filter((date) => date > previous.businessDate && date < input.date)
      .reduce(
        (sum, date) =>
          sum + netCashMovementPaise(input.entries, input.userId, date),
        0,
      );
    return (previous.countedPaise ?? 0) + movement;
  }

  const earlier = dates
    .filter((date) => date < input.date)
    .reduce(
      (sum, date) =>
        sum + netCashMovementPaise(input.entries, input.userId, date),
      0,
    );
  return input.initialFloatPaise + earlier;
}

function uniqueDates(
  entries: LedgerEntry[],
  counts: LedgerCount[],
  userId: string,
): string[] {
  const dates = new Set<string>();
  for (const entry of entries) {
    for (const posting of postEntry(entry)) {
      if (posting.userId === userId) {
        dates.add(posting.date);
      }
    }
    if (entry.createdBy === userId) {
      dates.add(entry.businessDate);
    }
  }
  for (const count of counts) {
    if (count.userId === userId) {
      dates.add(count.businessDate);
    }
  }
  return [...dates];
}

export function expectedCashPaise(openingPaise: number, totals: DayTotals): number {
  return (
    openingPaise +
    totals.cashIncomePaise +
    totals.cashFromOwnerPaise -
    totals.cashExpensePaise -
    totals.cashToOwnerPaise
  );
}

export function differencePaise(
  countedPaise: number,
  expectedPaise: number,
): number {
  return countedPaise - expectedPaise;
}

function entryTouchesCashOnDate(
  entry: LedgerEntry,
  userId: string,
  date: string,
): boolean {
  return postEntry(entry).some(
    (posting) =>
      posting.userId === userId &&
      posting.date === date &&
      posting.channel === "cash",
  );
}

function isCashEntryForUserOnDate(
  entry: LedgerEntry,
  userId: string,
  date: string,
): boolean {
  if (entryTouchesCashOnDate(entry, userId, date)) {
    return true;
  }
  return (
    entry.createdBy === userId &&
    entry.businessDate === date &&
    entry.mode === "cash"
  );
}

export function isCountStale(input: {
  userId: string;
  date: string;
  countedAt: Date;
  entries: LedgerEntry[];
}): boolean {
  return input.entries.some((entry) => {
    if (!isCashEntryForUserOnDate(entry, input.userId, input.date)) {
      return false;
    }
    const changedAt = entry.deletedAt ?? entry.updatedAt;
    return (
      entry.createdAt.getTime() > input.countedAt.getTime() ||
      changedAt.getTime() > input.countedAt.getTime()
    );
  });
}

export function reconcileDay(input: {
  userId: string;
  date: string;
  initialFloatPaise: number;
  entries: LedgerEntry[];
  counts: LedgerCount[];
}): DayReconciliation {
  const todayCount =
    input.counts.find(
      (count) => count.userId === input.userId && count.businessDate === input.date,
    ) ?? null;
  const openingPaise = computeOpeningPaise({
    userId: input.userId,
    date: input.date,
    initialFloatPaise: input.initialFloatPaise,
    entries: input.entries,
    counts: input.counts,
    openingOverridePaise: todayCount?.openingOverridePaise ?? null,
  });
  const totals = summarizeDay(input.entries, input.userId, input.date);
  const expectedPaise = expectedCashPaise(openingPaise, totals);
  const countedPaise = todayCount?.countedPaise ?? null;
  const difference =
    countedPaise === null ? null : differencePaise(countedPaise, expectedPaise);
  const staleCount =
    todayCount && countedPaise !== null
      ? isCountStale({
          userId: input.userId,
          date: input.date,
          countedAt: todayCount.countedAt,
          entries: input.entries,
        })
      : false;

  return {
    ...totals,
    openingPaise,
    expectedPaise,
    countedPaise,
    differencePaise: difference,
    staleCount,
  };
}

export function combineReconciliations(
  slips: DayReconciliation[],
): DayReconciliation {
  const combined = slips.reduce<DayReconciliation>(
    (sum, slip) => ({
      cashIncomePaise: sum.cashIncomePaise + slip.cashIncomePaise,
      cashExpensePaise: sum.cashExpensePaise + slip.cashExpensePaise,
      cashFromOwnerPaise: sum.cashFromOwnerPaise + slip.cashFromOwnerPaise,
      cashToOwnerPaise: sum.cashToOwnerPaise + slip.cashToOwnerPaise,
      onlinePaise: sum.onlinePaise + slip.onlinePaise,
      pendingPaise: sum.pendingPaise + slip.pendingPaise,
      openingPaise: sum.openingPaise + slip.openingPaise,
      expectedPaise: sum.expectedPaise + slip.expectedPaise,
      countedPaise: (sum.countedPaise ?? 0) + (slip.countedPaise ?? 0),
      differencePaise: (sum.differencePaise ?? 0) + (slip.differencePaise ?? 0),
      staleCount: sum.staleCount || slip.staleCount,
    }),
    {
      ...emptyTotals(),
      openingPaise: 0,
      expectedPaise: 0,
      countedPaise: 0,
      differencePaise: 0,
      staleCount: false,
    },
  );

  const missingCount = slips.some((slip) => slip.countedPaise === null);
  if (missingCount) {
    return {
      ...combined,
      countedPaise: null,
      differencePaise: null,
    };
  }

  return combined;
}

export function slipStatus(
  reconciliation: DayReconciliation,
): "matched" | "short" | "extra" | "pending" {
  if (reconciliation.countedPaise === null || reconciliation.differencePaise === null) {
    return "pending";
  }
  if (reconciliation.differencePaise === 0) {
    return "matched";
  }
  return reconciliation.differencePaise < 0 ? "short" : "extra";
}
