"use client";

import { useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { SettleSheet } from "@/components/settle-sheet";
import { Button } from "@/components/ui/button";
import type { OwnerEntry } from "@/lib/db/owner";
import { formatHindiDayMonth } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";

type PendingListProps = {
  entries: OwnerEntry[];
  totalPaise: number;
  today: string;
};

export function PendingList({ entries, totalPaise, today }: PendingListProps) {
  const [settling, setSettling] = useState<OwnerEntry | null>(null);

  if (entries.length === 0) {
    return <EmptyState description={strings.owner.emptyPending} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="font-amount text-[22px] leading-[1.5] tabular-nums">
        {strings.owner.pendingTotal}: {formatPaise(totalPaise)}
      </p>
      {entries.map((entry) => (
        <article
          key={entry.id}
          className="flex flex-col gap-3 rounded-[8px] border border-border bg-surface p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base leading-[1.5] font-medium">
                {strings.entryTypes[entry.type].title} · {entry.createdByName}
              </p>
              <p className="text-sm leading-[1.5] text-muted-foreground">
                {formatHindiDayMonth(entry.businessDate)} · {entry.category}
                {entry.roomNo ? ` · ${entry.roomNo}` : ""}
              </p>
            </div>
            <p className="font-amount text-lg leading-[1.5] tabular-nums">
              {formatPaise(entry.amountPaise)}
            </p>
          </div>
          <Button
            type="button"
            className="h-12 text-base"
            onClick={() => setSettling(entry)}
          >
            {strings.owner.settle}
          </Button>
        </article>
      ))}
      <SettleSheet
        open={Boolean(settling)}
        entryId={settling?.id ?? null}
        amountPaise={settling?.amountPaise ?? 0}
        today={today}
        onClose={() => setSettling(null)}
      />
    </div>
  );
}
