"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { settleEntry } from "@/app/actions/owner";
import { ModeSegmented } from "@/components/mode-segmented";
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
import { formatPaise } from "@/lib/money";
import { strings } from "@/lib/strings";
import type { PaymentMode } from "@/lib/entry";

type SettleSheetProps = {
  open: boolean;
  entryId: string | null;
  amountPaise: number;
  today: string;
  onClose: () => void;
};

export function SettleSheet({
  open,
  entryId,
  amountPaise,
  today,
  onClose,
}: SettleSheetProps) {
  const router = useRouter();
  const [mode, setMode] = useState<PaymentMode>("cash");
  const [date, setDate] = useState(today);
  const [pending, startTransition] = useTransition();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-[16px] p-4">
        <SheetHeader>
          <SheetTitle>{strings.owner.settle}</SheetTitle>
          <SheetDescription>{formatPaise(amountPaise)}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="settle-date">{strings.owner.settleDate}</Label>
          <Input
            id="settle-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <p id="settle-mode" className="text-base leading-[1.5] font-medium">
            {strings.owner.settleMode}
          </p>
          <ModeSegmented
            labelledBy="settle-mode"
            value={mode}
            modes={["cash", "online"]}
            onChange={setMode}
          />
        </div>
        <Button
          type="button"
          className="h-12 text-base"
          disabled={pending || !entryId}
          onClick={() => {
            if (!entryId || (mode !== "cash" && mode !== "online")) {
              return;
            }
            startTransition(async () => {
              const result = await settleEntry({
                id: entryId,
                settledDate: date,
                settledMode: mode,
              });
              if (!result.ok) {
                toast(result.error);
                return;
              }
              toast(strings.owner.settleSaved);
              onClose();
              router.refresh();
            });
          }}
        >
          {strings.owner.settle}
        </Button>
      </SheetContent>
    </Sheet>
  );
}
