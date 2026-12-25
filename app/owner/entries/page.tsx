import { OwnerEntryList } from "@/components/owner-entry-list";
import { todayBusinessDate } from "@/lib/dates";
import { loadLedgerThrough } from "@/lib/db/owner";
import { strings } from "@/lib/strings";
import type { EntryType, PaymentMode } from "@/lib/entry";

export const dynamic = "force-dynamic";

export default async function OwnerEntriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    userId?: string;
    type?: string;
    mode?: string;
  }>;
}) {
  const params = await searchParams;
  const today = todayBusinessDate();
  const date =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today;
  const ledger = await loadLedgerThrough(date);
  const entries = ledger.entries.filter((entry) => {
    const onDay =
      (entry.businessDate === date &&
        (!params.userId || entry.createdBy === params.userId)) ||
      (entry.settledDate === date &&
        (!params.userId || entry.settledBy === params.userId));
    if (!onDay) {
      return false;
    }
    if (params.type && entry.type !== (params.type as EntryType)) {
      return false;
    }
    if (params.mode && entry.mode !== (params.mode as PaymentMode)) {
      return false;
    }
    return true;
  });

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 py-6 sm:px-6">
      <h1 className="mb-4 font-heading text-[22px] leading-[1.5]">
        {strings.owner.entriesTitle}
      </h1>
      <OwnerEntryList
        entries={entries}
        today={today}
        date={date}
        userId={params.userId}
      />
    </main>
  );
}
