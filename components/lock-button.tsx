import { LockIcon } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { strings } from "@/lib/strings";

export function LockButton() {
  return (
    <form action={logout}>
      <Button
        type="submit"
        variant="ghost"
        className="h-12 min-w-12 gap-2 px-3 text-base text-white hover:bg-white/10 hover:text-white"
      >
        <LockIcon className="size-5" />
        <span>{strings.lock}</span>
      </Button>
    </form>
  );
}
