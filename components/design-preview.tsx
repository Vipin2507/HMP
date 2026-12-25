"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AmountInput } from "@/components/amount-input";
import { AppHeader } from "@/components/app-header";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DateStepper } from "@/components/date-stepper";
import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/entry-row";
import { ModeSegmented } from "@/components/mode-segmented";
import { PinPad } from "@/components/pin-pad";
import { Slip } from "@/components/slip";
import { StatusBanner } from "@/components/status-banner";
import { TypeTile } from "@/components/type-tile";
import { Button } from "@/components/ui/button";
import { todayBusinessDate, formatHindiDate } from "@/lib/dates";
import { ENTRY_TYPES, modesForType, type EntryType, type PaymentMode } from "@/lib/entry";
import { strings } from "@/lib/strings";

export function DesignPreview() {
  const today = todayBusinessDate();
  const [date, setDate] = useState(today);
  const [type, setType] = useState<EntryType>("income");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PaymentMode | null>("cash");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const dateLabel = useMemo(
    () => formatHindiDate(new Date()),
    [],
  );

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader
        dateLabel={dateLabel}
        userName={strings.preview.sampleUser}
        showLock={false}
      />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="font-heading text-[28px] leading-[1.5]">
            {strings.preview.title}
          </h1>
          <p className="text-base leading-[1.5] text-muted-foreground">
            {strings.preview.subtitle}
          </p>
        </div>

        <DateStepper value={date} today={today} onChange={setDate} />

        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-[22px] leading-[1.5]">
            {strings.entry.question}
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ENTRY_TYPES.map((entryType) => (
              <TypeTile
                key={entryType}
                type={entryType}
                selected={type === entryType}
                onSelect={(next) => {
                  setType(next);
                  const allowed = modesForType(next);
                  if (mode && !allowed.includes(mode)) {
                    setMode(allowed[0] ?? null);
                  }
                }}
              />
            ))}
          </div>
        </section>

        <section className="flex max-w-[640px] flex-col gap-4">
          <AmountInput
            value={amount}
            onChange={(display) => setAmount(display)}
          />
          <ModeSegmented
            value={mode}
            modes={modesForType(type)}
            onChange={setMode}
          />
          <Button
            type="button"
            className="h-12 text-base"
            onClick={() => toast(strings.entry.saved)}
          >
            {strings.entry.save}
          </Button>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-[22px] leading-[1.5]">
            {strings.entry.myToday}
          </h2>
          <EntryRow
            type="income"
            mode="cash"
            amountPaise={132000}
            detail={strings.preview.sampleDetail}
            canEdit
            onEdit={() => undefined}
            onCancel={() => setConfirmOpen(true)}
          />
          <EmptyState description={strings.entry.emptyToday} />
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Slip
            title={strings.preview.sampleUser}
            status="matched"
            figures={{
              cashIncomePaise: 0,
              onlinePaise: 132000,
              pendingPaise: 120000,
              expensePaise: 117000,
              fromOwnerPaise: 70000,
              toOwnerPaise: 0,
              openingPaise: 52000,
              expectedPaise: 5000,
              countedPaise: 5000,
              differencePaise: 0,
            }}
          />
          <div className="flex flex-col gap-3">
            <StatusBanner status="matched" />
            <StatusBanner status="short" differencePaise={-25000} />
            <StatusBanner status="extra" differencePaise={15000} />
            <StatusBanner status="pending" />
            <StatusBanner status="stale" />
          </div>
        </section>

        <section className="flex flex-col items-center gap-4">
          <h2 className="font-heading text-[22px] leading-[1.5]">
            {strings.login.pinTitle}
          </h2>
          <PinPad
            length={4}
            value={pin}
            error={pinError}
            onChange={(next) => {
              setPin(next);
              setPinError(undefined);
            }}
            onComplete={() => {
              setPinError(strings.login.wrongPin);
              setPin("");
            }}
          />
        </section>

        <Button
          type="button"
          variant="outline"
          className="h-12 w-fit text-base"
          onClick={() => setConfirmOpen(true)}
        >
          {strings.preview.openConfirm}
        </Button>
      </main>
      <ConfirmDialog
        open={confirmOpen}
        title={strings.preview.confirmTitle}
        description={strings.preview.confirmBody}
        destructive
        onOpenChange={setConfirmOpen}
        onConfirm={() => setConfirmOpen(false)}
      />
    </div>
  );
}
