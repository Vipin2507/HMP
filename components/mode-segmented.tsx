"use client";

import { strings } from "@/lib/strings";
import type { PaymentMode } from "@/lib/entry";
import { cn } from "@/lib/utils";

type ModeSegmentedProps = {
  value: PaymentMode | null;
  modes: PaymentMode[];
  onChange: (mode: PaymentMode) => void;
  labelledBy?: string;
  error?: string;
};

export function ModeSegmented({
  value,
  modes,
  onChange,
  labelledBy,
  error,
}: ModeSegmentedProps) {
  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-invalid={Boolean(error)}
        className="grid grid-cols-3 gap-2"
        style={{
          gridTemplateColumns: `repeat(${modes.length}, minmax(0, 1fr))`,
        }}
      >
        {modes.map((mode) => {
          const selected = value === mode;
          return (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(mode)}
              className={cn(
                "min-h-12 rounded-[12px] border px-2 text-base leading-[1.5] transition-colors duration-150",
                selected
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-surface text-foreground",
              )}
            >
              {strings.modes[mode]}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="text-sm leading-[1.5] text-expense" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
