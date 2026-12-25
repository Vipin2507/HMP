import { ReconciliationBoard } from "@/components/reconciliation-board";
import { EmptyState } from "@/components/empty-state";
import { todayBusinessDate } from "@/lib/dates";
import { getDayLockState } from "@/lib/db/entries";
import { loadLedgerThrough, usersForDay } from "@/lib/db/owner";
import {
  combineReconciliations,
  reconcileDay,
} from "@/lib/ledger";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

function parseDate(value: string | undefined, fallback: string): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

export default async function OwnerPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const today = todayBusinessDate();
  const date = parseDate(params.date, today);
  const [ledger, locked] = await Promise.all([
    loadLedgerThrough(date),
    getDayLockState(date),
  ]);
  const dayUsers = usersForDay(
    ledger.users,
    ledger.entries,
    ledger.counts,
    date,
  );

  const slips = dayUsers.map((user) => ({
    userId: user.id,
    name: user.name,
    figures: reconcileDay({
      userId: user.id,
      date,
      initialFloatPaise: user.initialFloatPaise,
      entries: ledger.entries,
      counts: ledger.counts,
    }),
  }));

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="mb-4 font-heading text-[22px] leading-[1.5]">
        {strings.owner.reconciliationTitle}
      </h1>
      {slips.length === 0 ? (
        <EmptyState description={strings.owner.emptyDay} />
      ) : (
        <ReconciliationBoard
          date={date}
          today={today}
          slips={slips}
          combined={combineReconciliations(slips.map((slip) => slip.figures))}
          locked={locked}
        />
      )}
    </main>
  );
}
