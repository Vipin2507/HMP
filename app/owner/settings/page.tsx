import { SettingsBoard } from "@/components/settings-board";
import { todayBusinessDate } from "@/lib/dates";
import {
  listAllCategories,
  listAuditRows,
  listLockedDays,
} from "@/lib/db/staff";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [categories, locks, audit] = await Promise.all([
    listAllCategories(),
    listLockedDays(),
    listAuditRows(),
  ]);

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 py-6 sm:px-6">
      <h1 className="mb-4 font-heading text-[22px] leading-[1.5]">
        {strings.owner.settingsTitle}
      </h1>
      <SettingsBoard
        categories={categories}
        locks={locks}
        audit={audit}
        today={todayBusinessDate()}
      />
    </main>
  );
}
