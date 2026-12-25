"use client";

import { useEffect } from "react";
import { DeleteIcon } from "lucide-react";
import { strings } from "@/lib/strings";
import { cn } from "@/lib/utils";

type PinPadProps = {
  length: 4 | 6;
  value: string;
  onChange: (next: string) => void;
  onComplete: (pin: string) => void;
  error?: string;
  disabled?: boolean;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"] as const;

export function PinPad({
  length,
  value,
  onChange,
  onComplete,
  error,
  disabled,
}: PinPadProps) {
  function appendDigit(digit: string) {
    if (value.length >= length) {
      return;
    }
    const next = `${value}${digit}`;
    onChange(next);
    if (next.length === length) {
      onComplete(next);
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (disabled) {
        return;
      }
      if (event.key >= "0" && event.key <= "9") {
        event.preventDefault();
        if (value.length >= length) {
          return;
        }
        const next = `${value}${event.key}`;
        onChange(next);
        if (next.length === length) {
          onComplete(next);
        }
      } else if (event.key === "Backspace") {
        event.preventDefault();
        onChange(value.slice(0, -1));
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, length, onChange, onComplete, value]);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <div
        className="flex items-center justify-center gap-3"
        aria-live="polite"
        aria-label={strings.login.pinProgress(value.length, length)}
      >
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            className={cn(
              "size-4 rounded-full border-2 border-brand",
              index < value.length ? "bg-brand" : "bg-transparent",
            )}
          />
        ))}
      </div>
      {error ? (
        <p className="text-center text-base leading-[1.5] text-expense" role="alert" aria-live="assertive">
          {error}
        </p>
      ) : (
        <p className="text-center text-sm leading-[1.5] text-muted-foreground">
          {length === 4 ? strings.login.pinHintEmployee : strings.login.pinHintOwner}
        </p>
      )}
      <div
        className="grid w-full grid-cols-3 gap-3"
        role="group"
        aria-label={strings.login.pinPadLabel}
      >
        {KEYS.map((key, index) => {
          if (key === "") {
            return <span key={`empty-${index}`} />;
          }
          if (key === "del") {
            return (
              <button
                key="del"
                type="button"
                disabled={disabled || value.length === 0}
                aria-label={strings.login.pinDelete}
                onClick={() => onChange(value.slice(0, -1))}
                className="flex h-16 min-h-16 items-center justify-center rounded-[12px] border border-border bg-surface text-foreground disabled:opacity-50"
              >
                <DeleteIcon className="size-6" />
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-label={strings.login.pinDigit(key)}
              onClick={() => appendDigit(key)}
              className="flex h-16 min-h-16 items-center justify-center rounded-[12px] border border-border bg-surface font-heading text-[28px] leading-[1.5] text-foreground"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
