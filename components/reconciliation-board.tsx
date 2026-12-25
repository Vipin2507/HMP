"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { overrideOpening } from "@/app/actions/owner";
import { lockDay, unlockDay } from "@/app/actions/staff";
import { AmountInput } from "@/components/amount-input";
import { DateStepper } from "@/components/date-stepper";
import { Slip, type SlipFigures } from "@/components/slip";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { DayReconciliation } from "@/lib/ledger";
import { slipStatus } from "@/lib/ledger";
import { formatHindiDate } from "@/lib/dates";
import { paiseToRupeeInput } from "@/lib/money";
import { buildDaySummary } from "@/lib/share-summary";
import { strings } from "@/lib/strings";

export type SlipCard = {
  userId: string;
  name: string;
  figures: DayReconciliation;
};

type ReconciliationBoardProps = {
  date: string;
  today: string;
  slips: SlipCard[];
  combined: DayReconciliation;
  locked: boolean;
};

function isoToDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 6, 30));
}

function toSlipFigures(figures: DayReconciliation): SlipFigures {
  return {
    cashIncomePaise: figures.cashIncomePaise,
    onlinePaise: figures.onlinePaise,
    pendingPaise: figures.pendingPaise,
    expensePaise: figures.cashExpensePaise,
    fromOwnerPaise: figures.cashFromOwnerPaise,
    toOwnerPaise: figures.cashToOwnerPaise,
    openingPaise: figures.openingPaise,
    expectedPaise: figures.expectedPaise,
    countedPaise: figures.countedPaise,
    differencePaise: figures.differencePaise,
  };
}

export function ReconciliationBoard({
  date,
  today,
  slips,
  combined,
  locked,
}: ReconciliationBoardProps) {
  const router = useRouter();
  const [overrideFor, setOverrideFor] = useState<SlipCard | null>(null);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [amountPaise, setAmountPaise] = useState(0);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const combinedTitle =
    slips.length > 2 ? strings.slip.combinedAll : strings.slip.combinedTwo;

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print">
        <DateStepper
          value={date}
          today={today}
          onChange={(next) => router.push(`/owner?date=${next}`)}
        />
      </div>
      <div className="no-print flex flex-wrap gap-3">
        <Button
          type="button"
          className="h-12 text-base"
          onClick={() => router.push(`/entry?date=${date}`)}
        >
          {strings.owner.newEntry}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const result = locked
                ? await unlockDay({ businessDate: date })
                : await lockDay({ businessDate: date });
              if (!result.ok) {
                toast(result.error);
                return;
              }
              toast(locked ? strings.owner.unlockSaved : strings.owner.lockSaved);
              router.refresh();
            });
          }}
        >
          {locked ? strings.owner.unlockDay : strings.owner.lockDay}
        </Button>
        <a
          href={`/api/export?from=${date}&to=${date}`}
          className="inline-flex h-12 items-center rounded-[12px] border border-border bg-surface px-4 text-base leading-[1.5]"
        >
          {strings.owner.exportCsv}
        </a>
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          onClick={() => window.print()}
        >
          {strings.owner.print}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          onClick={async () => {
            const text = buildDaySummary({
              dateLabel: formatHindiDate(isoToDate(date)),
              slips,
              combined,
              combinedTitle,
            });
            try {
              if (navigator.share) {
                await navigator.share({
                  title: strings.owner.reconciliationTitle,
                  text,
                });
                return;
              }
              await navigator.clipboard.writeText(text);
              toast(strings.pwa.shareCopied);
            } catch {
              toast(strings.pwa.shareFailed);
            }
          }}
        >
          {strings.owner.share}
        </Button>
      </div>
      {locked ? (
        <p className="rounded-[8px] border border-border bg-surface px-3 py-2 text-base leading-[1.5]">
          {strings.owner.dayLocked}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {slips.map((slip) => (
          <div key={slip.userId} className="flex flex-col gap-2">
            <Slip
              title={slip.name}
              figures={toSlipFigures(slip.figures)}
              status={slipStatus(slip.figures)}
              stale={slip.figures.staleCount}
              onOpen={() =>
                router.push(`/owner/entries?date=${date}&userId=${slip.userId}`)
              }
            />
            <Button
              type="button"
              variant="outline"
              className="no-print h-12 text-base"
              onClick={() => {
                setOverrideFor(slip);
                setAmountDisplay(paiseToRupeeInput(slip.figures.openingPaise));
                setAmountPaise(slip.figures.openingPaise);
                setReason("");
              }}
            >
              {strings.owner.overrideOpening}
            </Button>
          </div>
        ))}
      </div>

      {slips.length > 0 ? (
        <Slip
          title={combinedTitle}
          figures={toSlipFigures(combined)}
          status={slipStatus(combined)}
          stale={combined.staleCount}
        />
      ) : null}

      <Sheet open={Boolean(overrideFor)} onOpenChange={() => setOverrideFor(null)}>
        <SheetContent side="bottom" className="rounded-t-[16px] p-4">
          <SheetHeader>
            <SheetTitle>{strings.owner.overrideOpening}</SheetTitle>
            <SheetDescription>{overrideFor?.name}</SheetDescription>
          </SheetHeader>
          <AmountInput
            value={amountDisplay}
            onChange={(display, paise) => {
              setAmountDisplay(display);
              setAmountPaise(paise);
            }}
          />
          <div className="flex flex-col gap-2">
            <Label htmlFor="override-reason">{strings.owner.overrideReason}</Label>
            <Textarea
              id="override-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              if (!overrideFor) {
                return;
              }
              if (!reason.trim()) {
                toast(strings.validation.reasonRequired);
                return;
              }
              startTransition(async () => {
                const result = await overrideOpening({
                  userId: overrideFor.userId,
                  businessDate: date,
                  openingPaise: amountPaise,
                  reason,
                });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.owner.overrideSaved);
                setOverrideFor(null);
                router.refresh();
              });
            }}
          >
            {strings.save}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}
