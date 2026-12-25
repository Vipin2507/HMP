"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  cancelEntry,
  createEntry,
  saveCount,
  updateEntry,
} from "@/app/actions/entries";
import { AmountInput } from "@/components/amount-input";
import { DateStepper } from "@/components/date-stepper";
import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/entry-row";
import { ModeSegmented } from "@/components/mode-segmented";
import { OfflineBanner } from "@/components/offline-banner";
import { TypeTile } from "@/components/type-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { CategoryOption, EntryListItem } from "@/lib/db/entries";
import {
  ENTRY_TYPES,
  modesForType,
  type EntryType,
  type PaymentMode,
} from "@/lib/entry";
import { ROOM_RENT_CATEGORY } from "@/lib/entry-schema";
import { parseRupeeInput, paiseToRupeeInput } from "@/lib/money";
import { strings } from "@/lib/strings";

type Draft = {
  clientRequestId: string;
  type: EntryType;
  category: string;
  roomNo: string;
  guestName: string;
  note: string;
  amountDisplay: string;
  amountPaise: number;
  mode: PaymentMode | null;
};

type EntryScreenProps = {
  userId: string;
  role: "owner" | "employee";
  businessDate: string;
  today: string;
  locked: boolean;
  categories: CategoryOption[];
  entries: EntryListItem[];
  initialEdit?: EntryListItem | null;
};

function draftKey(userId: string) {
  return `mp:entry-draft:${userId}`;
}

function newDraft(type: EntryType = "income"): Draft {
  return {
    clientRequestId: crypto.randomUUID(),
    type,
    category: "",
    roomNo: "",
    guestName: "",
    note: "",
    amountDisplay: "",
    amountPaise: 0,
    mode: "cash",
  };
}

function subscribeDraft() {
  return () => undefined;
}

let cachedDraftKey = "";
let cachedDraftRaw: string | null = null;
let cachedDraft: Draft | null = null;

function readStoredDraft(userId: string): Draft | null {
  const key = draftKey(userId);
  const raw = window.localStorage.getItem(key);
  if (key === cachedDraftKey && raw === cachedDraftRaw) {
    return cachedDraft;
  }
  cachedDraftKey = key;
  cachedDraftRaw = raw;
  if (!raw) {
    cachedDraft = null;
    return null;
  }
  try {
    const saved = JSON.parse(raw) as Draft;
    cachedDraft = saved.clientRequestId ? saved : null;
    return cachedDraft;
  } catch {
    cachedDraft = null;
    return null;
  }
}

function detailFor(entry: EntryListItem): string {
  return [entry.roomNo, entry.guestName, entry.category, entry.note]
    .filter(Boolean)
    .join(" · ");
}

function draftFromEntry(entry: EntryListItem): Draft {
  return {
    clientRequestId: crypto.randomUUID(),
    type: entry.type,
    category: entry.category,
    roomNo: entry.roomNo ?? "",
    guestName: entry.guestName ?? "",
    note: entry.note ?? "",
    amountDisplay: paiseToRupeeInput(entry.amountPaise),
    amountPaise: entry.amountPaise,
    mode: entry.mode,
  };
}

export function EntryScreen({
  userId,
  role,
  businessDate,
  today,
  locked,
  categories,
  entries,
  initialEdit = null,
}: EntryScreenProps) {
  const router = useRouter();
  const storedDraft = useSyncExternalStore(
    subscribeDraft,
    () => readStoredDraft(userId),
    () => null,
  );
  const [freshDraft] = useState<Draft>(() => newDraft());
  const [draftOverride, setDraftOverride] = useState<Draft | null>(
    initialEdit ? draftFromEntry(initialEdit) : null,
  );
  const draft = draftOverride ?? storedDraft ?? freshDraft;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<EntryListItem | null>(initialEdit);
  const [cancelling, setCancelling] = useState<EntryListItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [countOpen, setCountOpen] = useState(false);
  const [countDisplay, setCountDisplay] = useState("");
  const [countPaise, setCountPaise] = useState(0);
  const [pending, startTransition] = useTransition();

  const typeCategories = useMemo(
    () => categories.filter((category) => category.type === draft.type),
    [categories, draft.type],
  );

  function updateDraft(patch: Partial<Draft>) {
    setDraftOverride((current) => {
      const next = { ...(current ?? draft), ...patch };
      window.localStorage.setItem(draftKey(userId), JSON.stringify(next));
      return next;
    });
  }

  function validate(current: Draft): Record<string, string> {
    const next: Record<string, string> = {};
    if (current.amountPaise <= 0) {
      next.amount = strings.validation.amountPositive;
    }
    if (!current.mode) {
      next.mode = strings.validation.modeRequired;
    }
    if (
      (current.type === "income" || current.type === "expense") &&
      !current.category
    ) {
      next.category = strings.validation.categoryRequired;
    }
    if (
      current.type === "income" &&
      current.category === ROOM_RENT_CATEGORY &&
      !current.roomNo.trim()
    ) {
      next.roomNo = strings.validation.roomRequired;
    }
    return next;
  }

  function payloadFrom(current: Draft) {
    const category =
      current.type === "income" || current.type === "expense"
        ? current.category
        : strings.entryTypes[current.type].title;
    return {
      clientRequestId: current.clientRequestId,
      businessDate,
      type: current.type,
      category,
      roomNo: current.roomNo,
      guestName: current.guestName,
      note: current.note,
      amountPaise: current.amountPaise,
      mode: current.mode,
    };
  }

  function save() {
    if (locked) {
      toast(strings.entry.lockedDay);
      return;
    }
    const nextErrors = validate(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    startTransition(async () => {
      const result = await createEntry(payloadFrom(draft));
      if (!result.ok) {
        toast(result.error);
        return;
      }
      toast(strings.entry.saved);
      const keptType = draft.type;
      const reset = newDraft(keptType);
      setDraftOverride(reset);
      setErrors({});
      window.localStorage.setItem(draftKey(userId), JSON.stringify(reset));
      router.refresh();
    });
  }

  function saveEdit() {
    if (!editing) {
      return;
    }
    const current: Draft = {
      ...draft,
      clientRequestId: draft.clientRequestId,
    };
    const nextErrors = validate(current);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    startTransition(async () => {
      const result = await updateEntry({
        ...payloadFrom(current),
        id: editing.id,
      });
      if (!result.ok) {
        toast(result.error);
        return;
      }
      toast(strings.entry.saved);
      setEditing(null);
      router.refresh();
    });
  }

  function startEdit(entry: EntryListItem) {
    setEditing(entry);
    setDraftOverride(draftFromEntry(entry));
    setErrors({});
  }

  return (
    <div className="flex flex-col gap-6 pb-28 lg:grid lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:pb-6">
      <div className="flex flex-col gap-6">
        <OfflineBanner />
        {storedDraft && !draftOverride ? (
          <p className="text-sm leading-[1.5] text-muted-foreground">
            {strings.entry.draftRestored}
          </p>
        ) : null}
        {role === "owner" ? (
          <DateStepper
            value={businessDate}
            today={today}
            onChange={(next) => router.push(`/entry?date=${next}`)}
          />
        ) : null}
        {locked ? (
          <p className="rounded-[8px] border border-border bg-surface px-3 py-2 text-base leading-[1.5]">
            {strings.entry.lockedDay}
          </p>
        ) : null}

        <section className="flex flex-col gap-3">
          <h1 className="font-heading text-[22px] leading-[1.5]">
            {strings.entry.question}
          </h1>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ENTRY_TYPES.map((type) => (
              <TypeTile
                key={type}
                type={type}
                selected={draft.type === type}
                onSelect={(next) => {
                  const allowed = modesForType(next);
                  updateDraft({
                    type: next,
                    category: "",
                    mode:
                      draft.mode && allowed.includes(draft.mode)
                        ? draft.mode
                        : "cash",
                  });
                }}
              />
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          {draft.type === "income" ? (
            <>
              <Field
                id="roomNo"
                label={strings.entry.roomNo}
                value={draft.roomNo}
                error={errors.roomNo}
                onChange={(roomNo) => updateDraft({ roomNo })}
              />
              <Field
                id="guestName"
                label={strings.entry.guestName}
                value={draft.guestName}
                onChange={(guestName) => updateDraft({ guestName })}
              />
              <CategorySelect
                label={strings.entry.incomeCategory}
                value={draft.category}
                options={typeCategories}
                error={errors.category}
                onChange={(category) => updateDraft({ category })}
              />
            </>
          ) : null}

          {draft.type === "expense" ? (
            <>
              <CategorySelect
                label={strings.entry.expenseCategory}
                value={draft.category}
                options={typeCategories}
                error={errors.category}
                onChange={(category) => updateDraft({ category })}
              />
              <div className="flex flex-col gap-2">
                <Label htmlFor="note">{strings.entry.description}</Label>
                <Textarea
                  id="note"
                  value={draft.note}
                  onChange={(event) => updateDraft({ note: event.target.value })}
                />
              </div>
            </>
          ) : null}

          <AmountInput
            value={draft.amountDisplay}
            error={errors.amount}
            onChange={(amountDisplay, amountPaise) =>
              updateDraft({ amountDisplay, amountPaise })
            }
          />

          <div className="flex flex-col gap-2">
            <p id="mode-label" className="text-base leading-[1.5] font-medium">
              {draft.type === "income"
                ? strings.entry.incomeMode
                : draft.type === "expense"
                  ? strings.entry.expenseMode
                  : strings.entry.transferMode}
            </p>
            <ModeSegmented
              labelledBy="mode-label"
              value={draft.mode}
              modes={modesForType(draft.type)}
              error={errors.mode}
              onChange={(mode) => updateDraft({ mode })}
            />
          </div>

          {draft.type === "from_owner" || draft.type === "to_owner" ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="transfer-note">{strings.entry.note}</Label>
              <Textarea
                id="transfer-note"
                value={draft.note}
                onChange={(event) => updateDraft({ note: event.target.value })}
              />
            </div>
          ) : null}

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background p-4 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0">
            <Button
              type="button"
              className="h-12 w-full text-base"
              disabled={pending || locked}
              onClick={editing ? saveEdit : save}
            >
              {strings.entry.save}
            </Button>
          </div>
        </section>
      </div>

      <aside className="flex flex-col gap-3">
        <h2 className="font-heading text-[22px] leading-[1.5]">
          {strings.entry.myToday}
        </h2>
        {entries.length === 0 ? (
          <EmptyState description={strings.entry.emptyToday} />
        ) : (
          entries.map((entry) => (
            <EntryRow
              key={entry.id}
              type={entry.type}
              mode={entry.mode}
              amountPaise={entry.amountPaise}
              detail={
                entry.deletedAt
                  ? `${strings.entry.cancelled}${entry.deleteReason ? ` · ${entry.deleteReason}` : ""}`
                  : detailFor(entry)
              }
              cancelled={Boolean(entry.deletedAt)}
              canEdit={!locked && !entry.deletedAt}
              onEdit={() => startEdit(entry)}
              onCancel={() => {
                setCancelling(entry);
                setCancelReason("");
              }}
            />
          ))
        )}
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          onClick={() => setCountOpen(true)}
          disabled={locked}
        >
          {strings.entry.closeDay}
        </Button>
      </aside>

      <Sheet open={Boolean(cancelling)} onOpenChange={() => setCancelling(null)}>
        <SheetContent side="bottom" className="rounded-t-[16px] p-4">
          <SheetHeader>
            <SheetTitle>{strings.entry.cancelEntry}</SheetTitle>
            <SheetDescription>{strings.entry.cancelReason}</SheetDescription>
          </SheetHeader>
          <Label htmlFor="cancel-reason">{strings.entry.cancelReason}</Label>
          <Textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
          />
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              if (!cancelling) {
                return;
              }
              if (!cancelReason.trim()) {
                toast(strings.entry.cancelReasonRequired);
                return;
              }
              startTransition(async () => {
                const result = await cancelEntry({
                  id: cancelling.id,
                  reason: cancelReason,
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

      <Sheet open={countOpen} onOpenChange={setCountOpen}>
        <SheetContent side="bottom" className="rounded-t-[16px] p-4">
          <SheetHeader>
            <SheetTitle>{strings.entry.countedCashQuestion}</SheetTitle>
            <SheetDescription>{strings.entry.countedCashHint}</SheetDescription>
          </SheetHeader>
          <AmountInput
            value={countDisplay}
            onChange={(display, paise) => {
              setCountDisplay(display);
              setCountPaise(paise);
            }}
          />
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              const parsed = parseRupeeInput(countDisplay);
              if (!parsed) {
                toast(strings.validation.amountRequired);
                return;
              }
              startTransition(async () => {
                const result = await saveCount({
                  businessDate,
                  countedPaise: countPaise,
                });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.entry.countedSaved);
                setCountOpen(false);
                setCountDisplay("");
                setCountPaise(0);
              });
            }}
          >
            {strings.entry.save}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <p className="text-sm leading-[1.5] text-expense" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CategorySelect({
  label,
  value,
  options,
  error,
  onChange,
}: {
  label: string;
  value: string;
  options: CategoryOption[];
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="category">{label}</Label>
      <select
        id="category"
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-[8px] border border-border bg-surface px-3 text-base leading-[1.5]"
      >
        <option value="">{strings.entry.categoryPlaceholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.label}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-sm leading-[1.5] text-expense" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
