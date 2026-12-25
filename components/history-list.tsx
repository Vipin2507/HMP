"use client";

import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { StatusBanner } from "@/components/status-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatHindiDate } from "@/lib/dates";
import { strings } from "@/lib/strings";
import type { SlipStatus } from "@/components/status-banner";

export type HistoryDay = {
  date: string;
  status: SlipStatus;
  differencePaise: number | null;
};

type HistoryListProps = {
  from: string;
  to: string;
  days: HistoryDay[];
};

function isoToDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 6, 30));
}

export function HistoryList({ from, to, days }: HistoryListProps) {
  const router = useRouter();

  function apply(nextFrom: string, nextTo: string) {
    router.push(`/owner/history?from=${nextFrom}&to=${nextTo}`);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="from-date">{strings.owner.fromDate}</Label>
          <Input
            id="from-date"
            type="date"
            value={from}
            onChange={(event) => apply(event.target.value, to)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="to-date">{strings.owner.toDate}</Label>
          <Input
            id="to-date"
            type="date"
            value={to}
            onChange={(event) => apply(from, event.target.value)}
          />
        </div>
      </div>

      {days.length === 0 ? (
        <EmptyState description={strings.owner.emptyHistory} />
      ) : (
        days.map((day) => (
          <Button
            key={day.date}
            type="button"
            variant="outline"
            className="h-auto min-h-12 flex-col items-stretch gap-2 py-3 text-left"
            onClick={() => router.push(`/owner?date=${day.date}`)}
          >
            <span className="font-heading text-lg leading-[1.5]">
              {formatHindiDate(isoToDate(day.date))}
            </span>
            <StatusBanner
              status={day.status}
              differencePaise={day.differencePaise ?? 0}
            />
          </Button>
        ))
      )}
    </div>
  );
}
