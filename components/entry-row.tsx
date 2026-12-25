import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";
import type { EntryType, PaymentMode } from "@/lib/entry";
import { cn } from "@/lib/utils";

const typeText: Record<EntryType, string> = {
  income: "text-income",
  expense: "text-expense",
  from_owner: "text-from-owner",
  to_owner: "text-to-owner",
};

type EntryRowProps = {
  type: EntryType;
  mode: PaymentMode;
  amountPaise: number;
  detail: string;
  cancelled?: boolean;
  canEdit?: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
};

export function EntryRow({
  type,
  mode,
  amountPaise,
  detail,
  cancelled,
  canEdit,
  onEdit,
  onCancel,
}: EntryRowProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[8px] border border-border bg-surface px-3 py-3",
        cancelled && "opacity-70",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className={cn("text-base leading-[1.5] font-medium", typeText[type])}>
          {strings.entryTypes[type].title}
          <span className="text-muted-foreground"> · {strings.modes[mode]}</span>
        </p>
        <p className="truncate text-sm leading-[1.5] text-muted-foreground">
          {detail}
        </p>
      </div>
      <p className="font-amount text-lg leading-[1.5] tabular-nums">
        {formatPaise(amountPaise)}
      </p>
      {canEdit ? (
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 px-3 text-sm"
            onClick={onEdit}
          >
            {strings.entry.edit}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-12 px-3 text-sm"
            onClick={onCancel}
          >
            {strings.entry.cancelEntry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
