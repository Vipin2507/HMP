import { HistoryList, type HistoryDay } from "@/components/history-list";
import { shiftIsoDate, todayBusinessDate } from "@/lib/dates";
import { loadLedgerThrough, usersForDay } from "@/lib/db/owner";
import {
  combineReconciliations,
  reconcileDay,
  slipStatus,
} from "@/lib/ledger";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

function parseDate(value: string | undefined, fallback: string): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

function eachDate(from: string, to: string): string[] {
  const dates: string[] = [];
  let current = from;
  while (current <= to && dates.length < 62) {
    dates.push(current);
    current = shiftIsoDate(current, 1);
  }
  return dates;
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const today = todayBusinessDate();
  const to = parseDate(params.to, today);
  const from = parseDate(params.from, shiftIsoDate(to, -6));
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const ledger = await loadLedgerThrough(end);

  const days: HistoryDay[] = eachDate(start, end)
    .map((date) => {
      const dayUsers = usersForDay(
        ledger.users,
        ledger.entries,
        ledger.counts,
        date,
      );
      const slips = dayUsers.map((user) =>
        reconcileDay({
          userId: user.id,
          date,
          initialFloatPaise: user.initialFloatPaise,
          entries: ledger.entries,
          counts: ledger.counts,
        }),
      );
      const combined = combineReconciliations(slips);
      const hasActivity =
        ledger.entries.some(
          (entry) =>
            entry.businessDate === date || entry.settledDate === date,
        ) || ledger.counts.some((count) => count.businessDate === date);
      return {
        date,
        status: slipStatus(combined),
        differencePaise: combined.differencePaise,
        hasActivity,
      };
    })
    .filter((day) => day.hasActivity)
    .map(({ date, status, differencePaise }) => ({
      date,
      status,
      differencePaise,
    }))
    .reverse();

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 py-6 sm:px-6">
      <h1 className="mb-4 font-heading text-[22px] leading-[1.5]">
        {strings.owner.historyTitle}
      </h1>
      <HistoryList from={start} to={end} days={days} />
    </main>
  );
}
