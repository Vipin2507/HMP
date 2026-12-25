"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  Clock3Icon,
  HistoryIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

const items = [
  { href: "/owner", label: strings.nav.reconciliation, icon: BookOpenIcon },
  { href: "/owner/pending", label: strings.nav.pending, icon: Clock3Icon },
  { href: "/owner/history", label: strings.nav.history, icon: HistoryIcon },
  { href: "/owner/staff", label: strings.nav.staff, icon: UsersIcon },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/owner") {
    return pathname === "/owner" || pathname.startsWith("/owner/entries");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function OwnerNav() {
  const pathname = usePathname();

  return (
    <>
      <nav
        aria-label={strings.a11y.mainNav}
        className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:gap-2 lg:border-r lg:border-border lg:bg-surface lg:p-4"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-[12px] px-3 text-base leading-[1.5]",
                active
                  ? "bg-brand text-white"
                  : "text-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/owner/settings"
          className={cn(
            "flex min-h-12 items-center gap-3 rounded-[12px] px-3 text-base leading-[1.5]",
            pathname.startsWith("/owner/settings")
              ? "bg-brand text-white"
              : "text-foreground hover:bg-muted",
          )}
        >
          <SettingsIcon className="size-5" aria-hidden="true" />
          {strings.nav.settings}
        </Link>
      </nav>
      <nav
        aria-label={strings.a11y.mainNav}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[max(8px,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="mx-auto grid max-w-[720px] grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 px-1 py-2 text-sm leading-[1.5]",
                  active ? "text-brand" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
