"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { lockDay, saveCategory, unlockDay } from "@/app/actions/staff";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuditRow, CategoryRow, LockedDay } from "@/lib/db/staff";
import { formatHindiDate, formatHindiDayMonth } from "@/lib/dates";
import { strings } from "@/lib/strings";
import type { EntryType } from "@/lib/entry";

type SettingsBoardProps = {
  categories: CategoryRow[];
  locks: LockedDay[];
  audit: AuditRow[];
  today: string;
};

export function SettingsBoard({
  categories,
  locks,
  audit,
  today,
}: SettingsBoardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<EntryType>("income");
  const [label, setLabel] = useState("");
  const [lockDate, setLockDate] = useState(today);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-[22px] leading-[1.5]">
          {strings.settings.categories}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="category-type">{strings.owner.filterType}</Label>
            <select
              id="category-type"
              value={type}
              onChange={(event) => setType(event.target.value as EntryType)}
              className="h-12 rounded-[8px] border border-border bg-surface px-3 text-base leading-[1.5]"
            >
              <option value="income">{strings.entryTypes.income.title}</option>
              <option value="expense">{strings.entryTypes.expense.title}</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="category-label">{strings.settings.categoryLabel}</Label>
            <Input
              id="category-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
            />
          </div>
        </div>
        <Button
          type="button"
          className="h-12 text-base"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const result = await saveCategory({ type, label });
              if (!result.ok) {
                toast(result.error);
                return;
              }
              toast(strings.settings.categorySaved);
              setLabel("");
              router.refresh();
            });
          }}
        >
          {strings.settings.addCategory}
        </Button>
        {categories.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface px-3 py-3"
          >
            <p className="text-base leading-[1.5]">
              {strings.entryTypes[category.type].title} · {category.label}
              {category.isActive ? "" : ` · ${strings.staff.inactive}`}
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-12 text-base"
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  const result = await saveCategory({
                    id: category.id,
                    type: category.type,
                    label: category.label,
                    isActive: !category.isActive,
                  });
                  if (!result.ok) {
                    toast(result.error);
                    return;
                  }
                  toast(strings.settings.categorySaved);
                  router.refresh();
                });
              }}
            >
              {category.isActive
                ? strings.settings.deactivateCategory
                : strings.settings.activateCategory}
            </Button>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-[22px] leading-[1.5]">
          {strings.settings.dayLock}
        </h2>
        <div className="flex flex-col gap-2">
          <Label htmlFor="lock-date">{strings.settings.lockDate}</Label>
          <Input
            id="lock-date"
            type="date"
            value={lockDate}
            onChange={(event) => setLockDate(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await lockDay({ businessDate: lockDate });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.owner.lockSaved);
                router.refresh();
              });
            }}
          >
            {strings.owner.lockDay}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await unlockDay({ businessDate: lockDate });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.owner.unlockSaved);
                router.refresh();
              });
            }}
          >
            {strings.owner.unlockDay}
          </Button>
        </div>
        <h3 className="font-heading text-lg leading-[1.5]">
          {strings.settings.lockedDays}
        </h3>
        {locks.length === 0 ? (
          <EmptyState description={strings.settings.emptyLocks} />
        ) : (
          locks.map((lock) => (
            <p
              key={lock.businessDate}
              className="rounded-[8px] border border-border bg-surface px-3 py-3 text-base leading-[1.5]"
            >
              {formatHindiDayMonth(lock.businessDate)} · {lock.lockedByName}
            </p>
          ))
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-[22px] leading-[1.5]">
          {strings.settings.auditLog}
        </h2>
        {audit.length === 0 ? (
          <EmptyState description={strings.settings.emptyAudit} />
        ) : (
          audit.map((row) => (
            <article
              key={row.id}
              className="rounded-[8px] border border-border bg-surface px-3 py-3"
            >
              <p className="text-base leading-[1.5]">
                {row.actorName} ·{" "}
                {strings.settings.actions[
                  row.action as keyof typeof strings.settings.actions
                ] ?? row.action}{" "}
                ·{" "}
                {strings.settings.entities[
                  row.entity as keyof typeof strings.settings.entities
                ] ?? row.entity}
              </p>
              <p className="text-sm leading-[1.5] text-muted-foreground">
                {formatHindiDate(row.createdAt)}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
