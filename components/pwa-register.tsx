"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};

function subscribe() {
  return () => undefined;
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function PwaRegister() {
  const standalone = useSyncExternalStore(subscribe, isStandalone, () => false);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }

    function onPrompt(event: Event) {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (standalone || dismissed || !installEvent) {
    return null;
  }

  return (
    <div className="no-print fixed inset-x-0 bottom-20 z-30 mx-auto flex w-full max-w-[640px] items-center gap-3 px-4 lg:bottom-4">
      <div className="flex flex-1 items-center justify-between gap-3 rounded-[12px] border border-border bg-surface px-3 py-2">
        <p className="text-sm leading-[1.5]">{strings.pwa.installHint}</p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 text-sm"
            onClick={() => setDismissed(true)}
          >
            {strings.close}
          </Button>
          <Button
            type="button"
            className="h-12 text-sm"
            onClick={async () => {
              await installEvent.prompt();
              setInstallEvent(null);
            }}
          >
            {strings.pwa.install}
          </Button>
        </div>
      </div>
    </div>
  );
}
