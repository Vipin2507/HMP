import {
  CheckCircle2Icon,
  CircleAlertIcon,
  Clock3Icon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";
import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

export type SlipStatus = "matched" | "short" | "extra" | "pending" | "stale";

type StatusBannerProps = {
  status: SlipStatus;
  differencePaise?: number;
};

export function StatusBanner({ status, differencePaise = 0 }: StatusBannerProps) {
  const amount = formatPaise(Math.abs(differencePaise));
  const config = {
    matched: {
      icon: CheckCircle2Icon,
      text: strings.slip.matched,
      className: "border-income-fill text-income",
    },
    short: {
      icon: TrendingDownIcon,
      text: strings.slip.short(amount),
      className: "border-expense-fill text-expense",
    },
    extra: {
      icon: TrendingUpIcon,
      text: strings.slip.extra(amount),
      className: "border-to-owner-fill text-to-owner",
    },
    pending: {
      icon: Clock3Icon,
      text: strings.slip.missingCount,
      className: "border-border text-muted-foreground",
    },
    stale: {
      icon: CircleAlertIcon,
      text: strings.slip.staleCount,
      className: "border-to-owner-fill text-to-owner",
    },
  }[status];

  const Icon = config.icon;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-[8px] border bg-surface px-3 py-2 text-base leading-[1.5]",
        config.className,
      )}
      role="status"
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span>{config.text}</span>
    </div>
  );
}
