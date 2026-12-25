"use client";

import { useSyncExternalStore } from "react";
import { strings } from "@/lib/strings";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);
  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

function getOffline() {
  return !navigator.onLine;
}

function getServerOffline() {
  return false;
}

export function OfflineBanner() {
  const offline = useSyncExternalStore(subscribe, getOffline, getServerOffline);

  if (!offline) {
    return null;
  }

  return (
    <p
      className="rounded-[8px] border border-border bg-surface px-3 py-2 text-base leading-[1.5]"
      role="status"
      aria-live="polite"
    >
      {strings.entry.offline}
    </p>
  );
}
