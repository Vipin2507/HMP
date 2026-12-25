"use client";

import { CheckIcon } from "lucide-react";
import { strings } from "@/lib/strings";
import type { EntryType } from "@/lib/entry";
import { cn } from "@/lib/utils";

const fillClass: Record<EntryType, string> = {
  income: "bg-income-fill",
  expense: "bg-expense-fill",
  from_owner: "bg-from-owner-fill",
  to_owner: "bg-to-owner-fill",
};

type TypeTileProps = {
  type: EntryType;
  selected: boolean;
  onSelect: (type: EntryType) => void;
};

export function TypeTile({ type, selected, onSelect }: TypeTileProps) {
  const copy = strings.entryTypes[type];

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(type)}
      className={cn(
        "relative flex min-h-[88px] flex-col items-start justify-center rounded-[12px] px-4 py-3 text-left text-white transition-[box-shadow,transform] duration-150",
        fillClass[type],
        selected
          ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
          : "ring-0",
      )}
    >
      {selected ? (
        <CheckIcon
          className="absolute top-3 right-3 size-5 text-white"
          aria-hidden="true"
        />
      ) : null}
      <span className="font-heading text-[22px] leading-[1.5] font-semibold text-white">
        {copy.title}
      </span>
      <span className="text-sm leading-[1.5] text-white">{copy.subtitle}</span>
      {selected ? (
        <span className="sr-only">{strings.preview.selected}</span>
      ) : null}
    </button>
  );
}
