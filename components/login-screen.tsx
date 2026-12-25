"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { login } from "@/app/actions/auth";
import { PinPad } from "@/components/pin-pad";
import { ThemeToggleOnSurface } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { pinLengthForRole } from "@/lib/auth/pin";
import type { LoginUser } from "@/lib/db/users";
import { strings } from "@/lib/strings";

const LAST_USER_KEY = "mp:lastUserId";

type LoginScreenProps = {
  users: LoginUser[];
};

function subscribeLastUser() {
  return () => undefined;
}

function getLastUserId() {
  return window.localStorage.getItem(LAST_USER_KEY);
}

function getServerLastUserId() {
  return null;
}

export function LoginScreen({ users }: LoginScreenProps) {
  const rememberedId = useSyncExternalStore(
    subscribeLastUser,
    getLastUserId,
    getServerLastUserId,
  );
  const [overrideId, setOverrideId] = useState<string | null | undefined>(
    undefined,
  );
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const selectedId =
    overrideId === undefined
      ? rememberedId && users.some((user) => user.id === rememberedId)
        ? rememberedId
        : null
      : overrideId;

  const selected = useMemo(
    () => users.find((user) => user.id === selectedId) ?? null,
    [selectedId, users],
  );

  function chooseUser(user: LoginUser) {
    window.localStorage.setItem(LAST_USER_KEY, user.id);
    setOverrideId(user.id);
    setPin("");
    setError(undefined);
  }

  function submitPin(nextPin: string) {
    if (!selected) {
      return;
    }
    startTransition(async () => {
      const result = await login({ userId: selected.id, pin: nextPin });
      if (result && !result.ok) {
        setError(result.error);
        setPin("");
      }
    });
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[420px] flex-col overflow-hidden px-4 py-3">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-[22px] leading-[1.5] font-semibold">
            {strings.hotelName}
          </p>
          <p className="text-sm leading-[1.5] text-muted-foreground">
            {strings.appTagline}
          </p>
        </div>
        <ThemeToggleOnSurface />
      </div>

      {users.length === 0 ? (
        <p className="text-base leading-[1.5]">{strings.login.noUsers}</p>
      ) : !selected ? (
        <div className="flex flex-1 flex-col gap-3">
          <h1 className="font-heading text-[28px] leading-[1.5]">
            {strings.login.title}
          </h1>
          <div className="grid gap-3">
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => chooseUser(user)}
                className="flex min-h-16 items-center justify-between rounded-[12px] border border-border bg-surface px-4 text-left"
              >
                <span className="font-heading text-[22px] leading-[1.5]">
                  {user.name}
                </span>
                <span className="text-sm leading-[1.5] text-muted-foreground">
                  {user.role === "owner"
                    ? strings.login.ownerRole
                    : strings.login.employeeRole}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center gap-2">
          <h1 className="font-heading text-[28px] leading-[1.5]">
            {strings.login.pinTitle}
          </h1>
          <p className="text-lg leading-[1.5]">{selected.name}</p>
          <PinPad
            length={pinLengthForRole(selected.role)}
            value={pin}
            error={error}
            disabled={pending}
            onChange={(next) => {
              setPin(next);
              setError(undefined);
            }}
            onComplete={submitPin}
          />
          <Button
            type="button"
            variant="outline"
            className="h-12 text-base"
            onClick={() => {
              setOverrideId(null);
              setPin("");
              setError(undefined);
            }}
          >
            {strings.login.changeUser}
          </Button>
        </div>
      )}
    </div>
  );
}
