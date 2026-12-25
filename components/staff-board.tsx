"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createUser,
  resetPin,
  setUserActive,
  updateUser,
} from "@/app/actions/staff";
import { AmountInput } from "@/components/amount-input";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StaffUser } from "@/lib/db/staff";
import { formatPaise, paiseToRupeeInput } from "@/lib/money";
import { strings } from "@/lib/strings";

type StaffBoardProps = {
  users: StaffUser[];
};

export function StaffBoard({ users }: StaffBoardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [floatDisplay, setFloatDisplay] = useState("");
  const [floatPaise, setFloatPaise] = useState(0);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editFloatDisplay, setEditFloatDisplay] = useState("");
  const [editFloatPaise, setEditFloatPaise] = useState(0);
  const [resetting, setResetting] = useState<StaffUser | null>(null);
  const [newPin, setNewPin] = useState("");
  const [deactivating, setDeactivating] = useState<StaffUser | null>(null);

  const employees = users.filter((user) => user.role === "employee");

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4">
        <h2 className="font-heading text-lg leading-[1.5]">
          {strings.staff.addEmployee}
        </h2>
        <div className="flex flex-col gap-2">
          <Label htmlFor="staff-name">{strings.staff.name}</Label>
          <Input
            id="staff-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="staff-pin">{strings.staff.pin}</Label>
          <Input
            id="staff-pin"
            inputMode="numeric"
            autoComplete="off"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
        <AmountInput
          label={strings.staff.initialFloat}
          value={floatDisplay}
          onChange={(display, paise) => {
            setFloatDisplay(display);
            setFloatPaise(paise);
          }}
        />
        <Button
          type="button"
          className="h-12 text-base"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const result = await createUser({
                name,
                pin,
                initialFloatPaise: floatPaise,
              });
              if (!result.ok) {
                toast(result.error);
                return;
              }
              toast(strings.staff.saved);
              setName("");
              setPin("");
              setFloatDisplay("");
              setFloatPaise(0);
              router.refresh();
            });
          }}
        >
          {strings.staff.addEmployee}
        </Button>
      </section>

      {employees.length === 0 ? (
        <EmptyState description={strings.staff.empty} />
      ) : null}

      {users.map((user) => (
        <article
          key={user.id}
          className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4"
        >
          <div>
            <p className="font-heading text-lg leading-[1.5]">{user.name}</p>
            <p className="text-sm leading-[1.5] text-muted-foreground">
              {user.role === "owner"
                ? strings.staff.roleOwner
                : strings.staff.roleEmployee}
              {" · "}
              {user.isActive ? strings.staff.active : strings.staff.inactive}
              {" · "}
              {strings.staff.initialFloat} {formatPaise(user.initialFloatPaise)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-12 text-base"
              onClick={() => {
                setEditing(user);
                setEditName(user.name);
                setEditFloatDisplay(paiseToRupeeInput(user.initialFloatPaise));
                setEditFloatPaise(user.initialFloatPaise);
              }}
            >
              {strings.staff.rename}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12 text-base"
              onClick={() => {
                setResetting(user);
                setNewPin("");
              }}
            >
              {strings.staff.resetPin}
            </Button>
            {user.isActive ? (
              <Button
                type="button"
                variant="outline"
                className="h-12 text-base"
                onClick={() => setDeactivating(user)}
              >
                {strings.staff.deactivate}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="h-12 text-base"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const result = await setUserActive({
                      id: user.id,
                      isActive: true,
                    });
                    if (!result.ok) {
                      toast(result.error);
                      return;
                    }
                    toast(strings.staff.saved);
                    router.refresh();
                  });
                }}
              >
                {strings.staff.activate}
              </Button>
            )}
          </div>
        </article>
      ))}

      {editing ? (
        <section className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4">
          <h2 className="font-heading text-lg leading-[1.5]">
            {strings.staff.rename}
          </h2>
          <Input
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            aria-label={strings.staff.name}
          />
          <AmountInput
            label={strings.staff.initialFloat}
            value={editFloatDisplay}
            onChange={(display, paise) => {
              setEditFloatDisplay(display);
              setEditFloatPaise(paise);
            }}
          />
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await updateUser({
                  id: editing.id,
                  name: editName,
                  initialFloatPaise: editFloatPaise,
                });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.staff.saved);
                setEditing(null);
                router.refresh();
              });
            }}
          >
            {strings.save}
          </Button>
        </section>
      ) : null}

      {resetting ? (
        <section className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4">
          <h2 className="font-heading text-lg leading-[1.5]">
            {strings.staff.resetPin}
          </h2>
          <p className="text-base leading-[1.5]">{strings.staff.confirmResetPin}</p>
          <Input
            inputMode="numeric"
            autoComplete="off"
            value={newPin}
            onChange={(event) =>
              setNewPin(
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, resetting.role === "owner" ? 6 : 4),
              )
            }
            aria-label={strings.staff.pin}
          />
          <Button
            type="button"
            className="h-12 text-base"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await resetPin({ id: resetting.id, pin: newPin });
                if (!result.ok) {
                  toast(result.error);
                  return;
                }
                toast(strings.staff.pinSaved);
                setResetting(null);
                router.refresh();
              });
            }}
          >
            {strings.staff.resetPin}
          </Button>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(deactivating)}
        title={strings.staff.deactivate}
        description={strings.staff.confirmDeactivate}
        destructive
        onOpenChange={(open) => {
          if (!open) {
            setDeactivating(null);
          }
        }}
        onConfirm={() => {
          if (!deactivating) {
            return;
          }
          startTransition(async () => {
            const result = await setUserActive({
              id: deactivating.id,
              isActive: false,
            });
            if (!result.ok) {
              toast(result.error);
              return;
            }
            toast(strings.staff.saved);
            setDeactivating(null);
            router.refresh();
          });
        }}
      />
    </div>
  );
}
