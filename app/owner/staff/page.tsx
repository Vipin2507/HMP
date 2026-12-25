import Link from "next/link";
import { StaffBoard } from "@/components/staff-board";
import { listStaffUsers } from "@/lib/db/staff";
import { strings } from "@/lib/strings";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const users = await listStaffUsers();

  return (
    <main className="mx-auto w-full max-w-[720px] px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-heading text-[22px] leading-[1.5]">
          {strings.owner.staffTitle}
        </h1>
        <Link
          href="/owner/settings"
          className="inline-flex h-12 items-center rounded-[12px] border border-border px-4 text-base leading-[1.5]"
        >
          {strings.owner.settingsLink}
        </Link>
      </div>
      <StaffBoard users={users} />
    </main>
  );
}
