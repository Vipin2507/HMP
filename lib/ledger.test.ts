import { describe, expect, it } from "vitest";
import {
  combineReconciliations,
  computeOpeningPaise,
  differencePaise,
  expectedCashPaise,
  isCountStale,
  reconcileDay,
  slipStatus,
  summarizeDay,
  type LedgerCount,
  type LedgerEntry,
} from "@/lib/ledger";

const userId = "user-1";
const otherId = "user-2";

function entry(
  partial: Partial<LedgerEntry> &
    Pick<LedgerEntry, "id" | "type" | "amountPaise" | "mode" | "businessDate">,
): LedgerEntry {
  return {
    createdBy: userId,
    createdAt: new Date("2026-04-02T06:00:00.000Z"),
    updatedAt: new Date("2026-04-02T06:00:00.000Z"),
    deletedAt: null,
    settledDate: null,
    settledMode: null,
    settledBy: null,
    ...partial,
  };
}

describe("reconcileDay", () => {
  it("matches the 520 / 700 / 1170 / 50 example", () => {
    const date = "2026-04-02";
    const entries: LedgerEntry[] = [
      entry({
        id: "from-owner",
        type: "from_owner",
        amountPaise: 70000,
        mode: "cash",
        businessDate: date,
      }),
      entry({
        id: "expense",
        type: "expense",
        amountPaise: 117000,
        mode: "cash",
        businessDate: date,
      }),
      entry({
        id: "online",
        type: "income",
        amountPaise: 132000,
        mode: "online",
        businessDate: date,
      }),
      entry({
        id: "pending",
        type: "income",
        amountPaise: 120000,
        mode: "pending",
        businessDate: date,
      }),
    ];

    const result = reconcileDay({
      userId,
      date,
      initialFloatPaise: 52000,
      entries,
      counts: [
        {
          userId,
          businessDate: date,
          countedPaise: 5000,
          openingOverridePaise: null,
          countedAt: new Date("2026-04-02T15:00:00.000Z"),
        },
      ],
    });

    expect(result.openingPaise).toBe(52000);
    expect(result.cashFromOwnerPaise).toBe(70000);
    expect(result.cashExpensePaise).toBe(117000);
    expect(result.onlinePaise).toBe(132000);
    expect(result.pendingPaise).toBe(120000);
    expect(result.expectedPaise).toBe(5000);
    expect(result.differencePaise).toBe(0);
  });

  it("counts pending cash only on the settlement date for the settler", () => {
    const pending = entry({
      id: "pending-income",
      type: "income",
      amountPaise: 120000,
      mode: "pending",
      businessDate: "2026-04-02",
      settledDate: "2026-04-03",
      settledMode: "cash",
      settledBy: otherId,
    });

    const originalDay = summarizeDay([pending], userId, "2026-04-02");
    expect(originalDay.pendingPaise).toBe(0);
    expect(originalDay.cashIncomePaise).toBe(0);

    const settlerDay = summarizeDay([pending], otherId, "2026-04-03");
    expect(settlerDay.cashIncomePaise).toBe(120000);

    const creatorLater = summarizeDay([pending], userId, "2026-04-03");
    expect(creatorLater.cashIncomePaise).toBe(0);

    const expected = expectedCashPaise(0, settlerDay);
    expect(expected).toBe(120000);
    expect(differencePaise(120000, expected)).toBe(0);
  });

  it("does not count a settled pending entry twice", () => {
    const pending = entry({
      id: "pending-income",
      type: "income",
      amountPaise: 50000,
      mode: "pending",
      businessDate: "2026-04-02",
      settledDate: "2026-04-02",
      settledMode: "cash",
      settledBy: userId,
    });
    const totals = summarizeDay([pending], userId, "2026-04-02");
    expect(totals.cashIncomePaise).toBe(50000);
    expect(totals.pendingPaise).toBe(0);
  });
});

describe("opening cash", () => {
  it("uses the latest earlier count plus later cash movement", () => {
    const counts: LedgerCount[] = [
      {
        userId,
        businessDate: "2026-04-01",
        countedPaise: 8000,
        openingOverridePaise: null,
        countedAt: new Date("2026-04-01T15:00:00.000Z"),
      },
    ];
    const entries = [
      entry({
        id: "mid",
        type: "income",
        amountPaise: 2000,
        mode: "cash",
        businessDate: "2026-04-02",
      }),
    ];
    expect(
      computeOpeningPaise({
        userId,
        date: "2026-04-03",
        initialFloatPaise: 0,
        entries,
        counts,
      }),
    ).toBe(10000);
  });

  it("starts from the initial float when no count exists", () => {
    const entries = [
      entry({
        id: "old",
        type: "expense",
        amountPaise: 1500,
        mode: "cash",
        businessDate: "2026-04-01",
      }),
    ];
    expect(
      computeOpeningPaise({
        userId,
        date: "2026-04-02",
        initialFloatPaise: 10000,
        entries,
        counts: [],
      }),
    ).toBe(8500);
  });
});

describe("combineReconciliations", () => {
  it("hides the combined difference when any count is missing", () => {
    const counted = reconcileDay({
      userId,
      date: "2026-04-02",
      initialFloatPaise: 0,
      entries: [],
      counts: [
        {
          userId,
          businessDate: "2026-04-02",
          countedPaise: 0,
          openingOverridePaise: null,
          countedAt: new Date("2026-04-02T15:00:00.000Z"),
        },
      ],
    });
    const missing = reconcileDay({
      userId: otherId,
      date: "2026-04-02",
      initialFloatPaise: 0,
      entries: [],
      counts: [],
    });
    const combined = combineReconciliations([counted, missing]);
    expect(combined.countedPaise).toBeNull();
    expect(combined.differencePaise).toBeNull();
    expect(slipStatus(combined)).toBe("pending");
  });
});

describe("stale count", () => {
  it("flags a cash entry changed after counting", () => {
    const countedAt = new Date("2026-04-02T15:00:00.000Z");
    const changed = entry({
      id: "late",
      type: "income",
      amountPaise: 1000,
      mode: "cash",
      businessDate: "2026-04-02",
      createdAt: new Date("2026-04-02T10:00:00.000Z"),
      updatedAt: new Date("2026-04-02T16:00:00.000Z"),
    });
    expect(
      isCountStale({
        userId,
        date: "2026-04-02",
        countedAt,
        entries: [changed],
      }),
    ).toBe(true);
  });
});
