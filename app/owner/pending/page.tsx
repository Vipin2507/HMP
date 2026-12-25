import { PendingList } from "@/components/pending-list";
import { todayBusinessDate } from "@/lib/dates";
import { listPendingEntries } from "@/lib/db/owner";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const entries = await listPendingEntries();
  const totalPaise = entries.reduce((sum, entry) => sum + entry.amountPaise, 0);

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 py-6 sm:px-6">
      <h1 className="mb-4 font-heading text-[22px] leading-[1.5]">
        {strings.owner.pendingTitle}
      </h1>
      <PendingList
        entries={entries}
        totalPaise={totalPaise}
        today={todayBusinessDate()}
      />
    </main>
  );
}
