import { AppHeader } from "@/components/app-header";
import { OwnerNav } from "@/components/owner-nav";
import { requireOwner } from "@/lib/auth/current-user";
import { formatHindiDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOwner();

  return (
    <div className="min-h-dvh bg-background pb-28 lg:pb-0">
      <div className="no-print">
        <AppHeader dateLabel={formatHindiDate(new Date())} userName={user.name} />
      </div>
      <div className="lg:flex">
        <div className="no-print lg:flex">
          <OwnerNav />
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
