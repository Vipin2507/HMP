"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseRupeeInput } from "@/lib/money";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

type AmountInputProps = {
  value: string;
  onChange: (display: string, paise: number) => void;
  error?: string;
  disabled?: boolean;
  id?: string;
  label?: string;
};

export function AmountInput({
  value,
  onChange,
  error,
  disabled,
  id,
  label = strings.entry.amount,
}: AmountInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId} className="text-base leading-[1.5]">
        {label}
      </Label>
      <div className="relative">
        <span
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-amount text-[28px] leading-[1.5] text-muted-foreground"
          aria-hidden="true"
        >
          {strings.entry.rupeeSymbol}
        </span>
        <Input
          id={inputId}
          inputMode="decimal"
          autoComplete="off"
          disabled={disabled}
          placeholder={strings.entry.amountPlaceholder}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-16 rounded-[8px] pr-3 pl-10 font-amount text-[28px] leading-[1.5] tabular-nums md:text-[28px]",
          )}
          onChange={(event) => {
            const parsed = parseRupeeInput(event.target.value);
            if (!parsed) {
              return;
            }
            onChange(parsed.display, parsed.paise);
          }}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-sm leading-[1.5] text-expense" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
