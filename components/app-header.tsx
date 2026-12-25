import { LockButton } from "@/components/lock-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { strings } from "@/lib/strings";

type AppHeaderProps = {
  dateLabel: string;
  userName?: string;
  showLock?: boolean;
};

export function AppHeader({
  dateLabel,
  userName,
  showLock = true,
}: AppHeaderProps) {
  return (
    <header className="bg-brand text-on-fill">
      <div className="mx-auto flex w-full max-w-[1120px] items-center gap-3 px-4 py-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <div className="min-w-0 flex-1">
          <p className="font-heading text-[22px] leading-[1.5] font-semibold">
            {strings.hotelName}
          </p>
          <p className="text-sm leading-[1.5] text-white">{dateLabel}</p>
          {userName ? (
            <p className="text-sm leading-[1.5] text-white">{userName}</p>
          ) : null}
        </div>
        <ThemeToggle />
        {showLock ? <LockButton /> : null}
      </div>
    </header>
  );
}
