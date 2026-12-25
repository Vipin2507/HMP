import { StatusBanner, type SlipStatus } from "@/components/status-banner";
import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

export type SlipFigures = {
  cashIncomePaise: number;
  onlinePaise: number;
  pendingPaise: number;
  expensePaise: number;
  fromOwnerPaise: number;
  toOwnerPaise: number;
  openingPaise: number;
  expectedPaise: number;
  countedPaise: number | null;
  differencePaise: number | null;
};

type SlipProps = {
  title: string;
  figures: SlipFigures;
  status: SlipStatus;
  stale?: boolean;
  onOpen?: () => void;
};

function Row({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1">
      <span className={cn("text-base leading-[1.5]", emphasize && "font-semibold")}>
        {label}
      </span>
      <span
        className={cn(
          "font-amount text-lg leading-[1.5] tabular-nums",
          emphasize && "text-[22px] font-semibold",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Slip({ title, figures, status, stale, onOpen }: SlipProps) {
  const counted =
    figures.countedPaise === null
      ? strings.slip.missingCount
      : formatPaise(figures.countedPaise);
  const difference =
    figures.differencePaise === null
      ? strings.slip.none
      : formatPaise(figures.differencePaise);

  const body = (
    <>
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 className="font-heading text-[22px] leading-[1.5]">{title}</h2>
      </div>
      <StatusBanner
        status={status}
        differencePaise={figures.differencePaise ?? 0}
      />
      {stale ? (
        <div className="mt-2">
          <StatusBanner status="stale" />
        </div>
      ) : null}
      <div className="mt-4">
        <Row label={strings.slip.opening} value={formatPaise(figures.openingPaise)} />
        <Row
          label={strings.slip.cashIncome}
          value={`+ ${formatPaise(figures.cashIncomePaise)}`}
        />
        <Row
          label={strings.slip.fromOwner}
          value={`+ ${formatPaise(figures.fromOwnerPaise)}`}
        />
        <Row
          label={strings.slip.expense}
          value={`− ${formatPaise(figures.expensePaise)}`}
        />
        <Row
          label={strings.slip.toOwner}
          value={`− ${formatPaise(figures.toOwnerPaise)}`}
        />
        <div className="my-2 border-t-2 border-foreground" />
        <Row
          label={strings.slip.expected}
          value={formatPaise(figures.expectedPaise)}
          emphasize
        />
        <Row label={strings.slip.counted} value={counted} emphasize />
        <div className="my-2 border-t border-border" />
        <Row label={strings.slip.difference} value={difference} emphasize />
      </div>
      <div className="mt-4 border-t border-dashed border-border pt-3 text-sm leading-[1.5] text-muted-foreground">
        <Row label={strings.slip.online} value={formatPaise(figures.onlinePaise)} />
        <Row label={strings.slip.pending} value={formatPaise(figures.pendingPaise)} />
      </div>
    </>
  );

  const className =
    "w-full rounded-[4px] border border-border bg-surface p-4 text-left";

  if (onOpen) {
    return (
      <button type="button" onClick={onOpen} className={className}>
        {body}
      </button>
    );
  }

  return <article className={className}>{body}</article>;
}
