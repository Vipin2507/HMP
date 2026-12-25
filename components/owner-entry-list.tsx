"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cancelEntry } from "@/app/actions/entries";
import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/entry-row";
import { SettleSheet } from "@/components/settle-sheet";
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
import type { OwnerEntry } from "@/lib/db/owner";
import { ENTRY_TYPES, PAYMENT_MODES, type EntryType, type PaymentMode } from "@/lib/entry";
import { strings } from "@/lib/strings";

type OwnerEntryListProps = {
  entries: OwnerEntry[];
  today: string;
  date: string;
  userId?: string;
};

function detailFor(entry: OwnerEntry): string {
  return [
    entry.createdByName,
    entry.roomNo,
    entry.guestName,
    entry.category,
    entry.note,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function OwnerEntryList({
  entries,
  today,
  date,
  userId,
}: OwnerEntryListProps) {
  const router = useRouter();
  const [type, setType] = useState<EntryType | "all">("all");
  const [mode, setMode] = useState<PaymentMode | "all">("all");
  const [cancelling, setCancelling] = useState<OwnerEntry | null>(null);
  const [reason, setReason] = useState("");
  const [settling, setSettling] = useState<OwnerEntry | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        if (type !== "all" && entry.type !== type) {
          return false;
        }
        if (mode !== "all" && entry.mode !== mode) {
          return false;
        }
        return true;
      }),
    [entries, mode, type],
  );

  function setFilter(nextType: string, nextMode: string) {
    const params = new URLSearchParams({ date });
    if (userId) {
      params.set("userId", userId);
    }
    if (nextType !== "all") {
      params.set("type", nextType);
    }
    if (nextMode !== "all") {
      params.set("mode", nextMode);
    }
    router.replace(`/owner/entries?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-type">{strings.owner.filterType}</Label>
          <select
            id="filter-type"
            value={type}
            onChange={(event) => {
              const next = event.target.value as EntryType | "all";
              setType(next);
              setFilter(next, mode);
            }}
            className="h-12 rounded-[8px] border border-border bg-surface px-3 text-base leading-[1.5]"
          >
            <option value="all">{strings.owner.filterAll}</option>
            {ENTRY_TYPES.map((value) => (
              <option key={value} value={value}>
                {strings.entryTypes[value].title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-mode">{strings.owner.filterMode}</Label>
          <select
            id="filter-mode"
            value={mode}
            onChange={(event) => {
              const next = event.target.value as PaymentMode | "all";
              setMode(next);
              setFilter(type, next);
            }}
            className="h-12 rounded-[8px] border border-border bg-surface px-3 text-base leading-[1.5]"
          >
            <option value="all">{strings.owner.filterAll}</option>
            {PAYMENT_MODES.map((value) => (
              <option key={value} value={value}>
                {strings.modes[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState description={strings.owner.emptyDay} />
      ) : (
        filtered.map((entry) => (
          <div key={entry.id} className="flex flex-col gap-2">
            <EntryRow
              type={entry.type}
              mode={entry.mode}
              amountPaise={entry.amountPaise}
              detail={
                entry.deletedAt
                  ? `${strings.entry.cancelled}${entry.deleteReason ? ` · ${entry.deleteReason}` : ""} · ${detailFor(entry)}`
                  : detailFor(entry)
              }
              cancelled={Boolean(entry.deletedAt)}
              canEdit={!entry.deletedAt}
              onEdit={() =>
                router.push(`/entry?date=${entry.businessDate}&edit=${entry.id}`)
              }
              onCancel={() => {
                setCancelling(entry);
                setReason("");
              }}
            />
            {entry.mode === "pending" && !entry.settledDate && !entry.deletedAt ? (
              <Button
                type="button"
                className="h-12 text-base"
                onClick={() => setSettling(entry)}
              >
                {strings.owner.settle}
              </Button>
            ) : null}
          </div>
        ))
      )}

      <Sheet open={Boolean(cancelling)} onOpenChange={() => setCancelling(null)}>
        <SheetContent side="bottom" className="rounded-t-[16px] p-4">
          <SheetHeader>
            <SheetTitle>{strings.entry.cancelEntry}</SheetTitle>
            <SheetDescription>{strings.entry.cancelReason}</SheetDescription>
          </SheetHeader>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-label={strings.entry.cancelReason}
          />
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              if (!cancelling) {
                return;
              }
              if (!reason.trim()) {
                toast(strings.entry.cancelReasonRequired);
                return;
              }
              startTransition(async () => {
                const result = await cancelEntry({
                  id: cancelling.id,
                  reason,
                });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                setCancelling(null);
                router.refresh();
              });
            }}
          >
            {strings.entry.cancelEntry}
          </Button>
        </SheetContent>
      </Sheet>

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
