import { AppHeader } from "@/components/app-header";
import { EntryScreen } from "@/components/entry-screen";
import { requireUser } from "@/lib/auth/current-user";
import { formatHindiDate, todayBusinessDate } from "@/lib/dates";
import {
  getDayLockState,
  getEntryById,
  listActiveCategories,
  listOwnEntriesForDate,
} from "@/lib/db/entries";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

export default async function EntryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; edit?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const today = todayBusinessDate();
  const requested = params.date;
  const businessDate =
    user.role === "owner" && requested && /^\d{4}-\d{2}-\d{2}$/.test(requested)
      ? requested
      : today;
  const editEntry =
    user.role === "owner" && params.edit
      ? await getEntryById(params.edit)
      : null;

  const [categories, entries, locked] = await Promise.all([
    listActiveCategories(),
    listOwnEntriesForDate({
      userId: user.id,
      businessDate,
      includeCancelled: user.role === "owner",
    }),
    getDayLockState(businessDate),
  ]);

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader dateLabel={formatHindiDate(new Date())} userName={user.name} />
      <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8">
        <p className="sr-only">{strings.nav.entry}</p>
        <EntryScreen
          userId={user.id}
          role={user.role}
          businessDate={businessDate}
          today={today}
          locked={locked}
          categories={categories}
          entries={entries}
          initialEdit={editEntry}
        />
      </main>
    </div>
  );
}
