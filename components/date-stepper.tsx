"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatHindiDate, shiftIsoDate } from "@/lib/dates";
import { strings } from "@/lib/strings";

type DateStepperProps = {
  value: string;
  today: string;
  onChange: (next: string) => void;
  showTodayShortcut?: boolean;
};

function isoToDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 6, 30));
}

export function DateStepper({
  value,
  today,
  onChange,
  showTodayShortcut = true,
}: DateStepperProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-12"
        aria-label={strings.previousDay}
        onClick={() => onChange(shiftIsoDate(value, -1))}
      >
        <ChevronLeftIcon className="size-5" />
      </Button>
      <p className="min-w-0 flex-1 text-center font-heading text-lg leading-[1.5]">
        {formatHindiDate(isoToDate(value))}
      </p>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-12"
        aria-label={strings.nextDay}
        onClick={() => onChange(shiftIsoDate(value, 1))}
      >
        <ChevronRightIcon className="size-5" />
      </Button>
      {showTodayShortcut ? (
        <Button
          type="button"
          variant="outline"
          className="h-12 px-4 text-base"
          onClick={() => onChange(today)}
          disabled={value === today}
        >
          {strings.today}
        </Button>
      ) : null}
    </div>
  );
}
